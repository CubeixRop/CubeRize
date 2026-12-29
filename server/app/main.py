"""Loopback-first CubeRize API and durable local production workflow."""

from __future__ import annotations

import json
import os
import sqlite3
import threading
import uuid
from contextlib import asynccontextmanager, closing, contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator, Literal, TypeVar

from fastapi import FastAPI, Header, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from .schemas import (
    AgentConnection,
    AgentOutputInput,
    AgentTaskRecord,
    AgentModelChoice,
    AgentHandoff,
    ExportRequest,
    HandoffAccepted,
    PortableStyleFile,
    ReplaceStyleSkill,
    Routine,
    RoutineCreate,
    RunGuidanceInput,
    SceneUpdate,
    Skill,
    SkillCreate,
    StageRecord,
    StageState,
    Style,
    StyleCreate,
    StylePatch,
    Video,
    VideoCreate,
    Visibility,
    WorkflowRun,
    WorkflowStart,
)
from .routine_scheduler import DueRoutine, RoutineScheduler
from . import engine
from .analysis import AnalysisAsset, VideoAnalysis
from .analysis_api import create_analysis_router
from .appearance_api import create_appearance_router
from .workflow import STAGES, WorkflowManager

T = TypeVar("T")
MEDIA_ROOT = Path(os.environ.get("CUBERIZE_MEDIA_ROOT", Path(__file__).resolve().parents[1] / "media"))
_workflow: WorkflowManager | None = None
_routine_scheduler: RoutineScheduler | None = None
_routine_lock = threading.RLock()
PORTABLE_STYLE_MAX_BYTES = 262_144


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _id() -> str:
    return str(uuid.uuid4())


def _db_path() -> Path:
    configured = os.environ.get("CUBERIZE_DB_PATH")
    return Path(configured) if configured else Path(__file__).resolve().parents[1] / "cuberize.db"


@contextmanager
def _connect() -> Iterator[sqlite3.Connection]:
    """Commit or roll back before releasing the handle, including on Windows."""
    path = _db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(path, timeout=15)) as conn, conn:
        conn.execute("PRAGMA busy_timeout=15000")
        conn.execute(
            "CREATE TABLE IF NOT EXISTS records ("
            "kind TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, "
            "PRIMARY KEY (kind, id))"
        )
        yield conn


def _as_data(value: Any) -> dict[str, Any]:
    return value.model_dump(mode="json") if hasattr(value, "model_dump") else value


def _save(kind: str, value: Any) -> None:
    data = _as_data(value)
    with _connect() as conn:
        conn.execute(
            "INSERT INTO records(kind,id,payload) VALUES(?,?,?) "
            "ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload",
            (kind, data["id"], json.dumps(data, ensure_ascii=False)),
        )


def _get(kind: str, record_id: str, schema: type[T]) -> T | None:
    with _connect() as conn:
        row = conn.execute(
            "SELECT payload FROM records WHERE kind=? AND id=?", (kind, record_id)
        ).fetchone()
    return schema.model_validate_json(row[0]) if row else None  # type: ignore[attr-defined]


def _all(kind: str, schema: type[T]) -> list[T]:
    with _connect() as conn:
        rows = conn.execute(
            "SELECT payload FROM records WHERE kind=? ORDER BY rowid", (kind,)
        ).fetchall()
    return [schema.model_validate_json(row[0]) for row in rows]  # type: ignore[attr-defined]


def _actor(x_actor_id: str | None) -> str:
    """Local development identity only; this header is not authentication."""
    return (x_actor_id or "local-user").strip() or "local-user"


def _visible_skill(skill_id: str, actor_id: str) -> Skill:
    skill = _get("skill", skill_id, Skill)
    if skill is None:
        raise HTTPException(status_code=404, detail="Skill not found")
    if skill.owner_id == actor_id:
        return skill
    shared = any(
        style.visibility == Visibility.EVERYONE and style.skill_id == skill_id
        for style in _all("style", Style)
    )
    if not shared:
        raise HTTPException(status_code=404, detail="Skill not found")
    return skill


def _visible_style(style_id: str, actor_id: str) -> Style:
    style = _get("style", style_id, Style)
    if style is None or (style.owner_id != actor_id and style.visibility != Visibility.EVERYONE):
        raise HTTPException(status_code=404, detail="Style not found")
    return style


def _actor_style(style: Style, actor_id: str) -> Style:
    favorite = _get("favorite", f"{actor_id}:{style.id}", FavoriteRecord)
    return style.model_copy(update={"favorite": favorite.favorite if favorite else False})


def _initialize() -> None:
    """Create local storage without preloading or changing the user's catalog."""
    with _connect():
        pass


def _recover_interrupted() -> None:
    """Mark jobs whose process died as failed while keeping review waits resumable."""
    for run in _all("run", WorkflowRun):
        if run.state in {StageState.RUNNING, StageState.QUEUED}:
            failed_stages = [
                stage.model_copy(update={"state": StageState.FAILED, "error": "Application restarted during this stage."})
                if stage.state in {StageState.RUNNING, StageState.QUEUED} else stage
                for stage in run.stages
            ]
            updated = run.model_copy(update={
                "state": StageState.FAILED,
                "stages": failed_stages,
                "error": "Application restarted while the workflow was active.",
            })
            _save("run", updated)
            video = _get("video", run.video_id, Video)
            if video and video.status == "building":
                _save("video", video.model_copy(update={"status": "failed"}))


def _capabilities() -> dict[str, Any]:
    from .media import capabilities
    from .agents import provider_status
    return {**capabilities(), "agent_provider": provider_status()}


@asynccontextmanager
async def lifespan(_: FastAPI):
    global _workflow, _routine_scheduler
    if engine.info()["stages"] != list(STAGES):
        raise RuntimeError("The installed CubeRize engine has an incompatible stage sequence.")
    _initialize()
    _recover_interrupted()
    _workflow = WorkflowManager(
        _get_run, _get_video, _save, _save, MEDIA_ROOT,
        load_agent_task=lambda task_id: _get("agent_task", task_id, AgentTaskRecord),
        save_agent_task=_save,
    )
    _routine_scheduler = RoutineScheduler(
        lambda: _all("routine", Routine), _run_scheduled_routine
    )
    _routine_scheduler.start()
    try:
        yield
    finally:
        _routine_scheduler.close()
        _routine_scheduler = None
        _workflow.close(wait=False)
        _workflow = None


app = FastAPI(
    title="CubeRize API",
    version="0.1.6",
    description="Local single-user video production app. Bind the server to loopback only.",
    lifespan=lifespan,
)
app.include_router(create_analysis_router(MEDIA_ROOT, _save, _get, _all, _actor))
app.include_router(create_appearance_router(_save, _get, _actor))


@app.exception_handler(RequestValidationError)
async def safe_validation_error(_: Request, error: RequestValidationError) -> JSONResponse:
    """Validation diagnostics must never echo request bodies containing secrets."""
    details = [
        {"loc": [str(part) for part in item.get("loc", ())], "msg": item.get("msg", "Invalid request"), "type": item.get("type", "value_error")}
        for item in error.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": details})


class FavoriteRecord:
    """Minimal record shim for actor-specific favorites in SQLite."""
    def __init__(self, favorite: bool) -> None:
        self.favorite = favorite

    @classmethod
    def model_validate_json(cls, payload: str) -> "FavoriteRecord":
        return cls(bool(json.loads(payload).get("favorite", False)))


def _get_run(run_id: str) -> WorkflowRun | None:
    return _get("run", run_id, WorkflowRun)


def _get_video(video_id: str) -> Video | None:
    return _get("video", video_id, Video)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "mode": "local", "capabilities": _capabilities()}


@app.post("/api/agent/connection-test")
def test_agent_connection() -> dict[str, Any]:
    """Check the configured endpoint without returning model text or credentials."""
    from dataclasses import replace
    from .agents import AgentProviderError, ChatCompletionClient, active_config

    config = active_config()
    if not config.configured:
        raise HTTPException(status_code=409, detail="Configure an AI endpoint and model before testing the connection.")
    try:
        ChatCompletionClient(replace(config, timeout_seconds=min(config.timeout_seconds, 15))).complete(
            "This is a connection check. Reply with OK only.", "OK", max_tokens=8,
        )
    except AgentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from None
    return {"connected": True, "model": config.model, "message": "The model endpoint responded successfully."}


@app.get("/api/agent/models")
def list_agent_models() -> dict[str, Any]:
    from .agents import AgentProviderError, ChatCompletionClient, active_config

    try:
        return {"models": ChatCompletionClient().models(), "selected": active_config().model}
    except AgentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from None


@app.put("/api/agent/model")
def select_agent_model(body: AgentModelChoice) -> dict[str, Any]:
    from dataclasses import replace
    from .agents import AgentProviderError, ChatCompletionClient, active_config, provider_status, set_session_config

    if any(run.state in {StageState.QUEUED, StageState.RUNNING, StageState.WAITING_REVIEW} for run in _all("run", WorkflowRun)):
        raise HTTPException(status_code=409, detail="Finish or stop active workflows before changing models.")
    config = replace(active_config(), model=body.model.strip())
    if not config.configured:
        raise HTTPException(status_code=409, detail="Connect an AI provider first.")
    try:
        ChatCompletionClient(replace(config, timeout_seconds=min(config.timeout_seconds, 15))).complete(
            "This is a connection check. Reply with OK only.", "OK", max_tokens=8,
        )
    except AgentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from None
    set_session_config(config)
    return provider_status()


@app.post("/api/agent/connection")
def connect_agent(body: AgentConnection) -> dict[str, Any]:
    """Verify a local session connection before making it available to new runs."""
    from .agents import AgentProviderError, ChatCompletionClient, ProviderConfig, provider_status, set_session_config

    if any(run.state in {"queued", "running", "waiting_review"} for run in _all("run", WorkflowRun)):
        raise HTTPException(status_code=409, detail="Finish or stop the active workflow before changing its AI connection.")
    config = ProviderConfig(body.base_url.strip().rstrip("/"), body.model.strip(), body.api_key.get_secret_value(), 90)
    if not config.configured:
        raise HTTPException(status_code=422, detail="Use HTTPS for remote providers, or HTTP only for a local loopback model. Enter a base URL without credentials, query parameters, or fragments, and a model name.")
    try:
        from dataclasses import replace
        ChatCompletionClient(replace(config, timeout_seconds=15)).complete(
            "This is a connection check. Reply with OK only.", "OK", max_tokens=8,
        )
    except AgentProviderError as error:
        raise HTTPException(status_code=502, detail=str(error)) from None
    set_session_config(config)
    return {"connected": True, "model": config.model, "message": "Connected for this app session.", "provider": provider_status()}


@app.get("/api/bootstrap")
def bootstrap(x_actor_id: str | None = Header(default=None)) -> dict[str, Any]:
    actor = _actor(x_actor_id)
    return {
        "skills": [skill.model_dump(mode="json") for skill in list_skills(actor)],
        "styles": [style.model_dump(mode="json") for style in list_styles(actor)],
        "routines": [routine.model_dump(mode="json") for routine in list_routines(actor)],
        "videos": [video.model_dump(mode="json") for video in list_videos(actor)],
        "runs": [run.model_dump(mode="json") for run in list_runs(actor)],
        "capabilities": _capabilities(),
    }


@app.get("/api/skills", response_model=list[Skill])
def list_skills(x_actor_id: str | None = Header(default=None)) -> list[Skill]:
    actor = _actor(x_actor_id)
    shared_ids = {
        style.skill_id for style in _all("style", Style)
        if style.visibility == Visibility.EVERYONE and style.skill_id
    }
    return [skill for skill in _all("skill", Skill) if skill.owner_id == actor or skill.id in shared_ids]


@app.post("/api/skills", response_model=Skill, status_code=status.HTTP_201_CREATED)
def create_skill(body: SkillCreate, x_actor_id: str | None = Header(default=None)) -> Skill:
    skill = Skill(id=_id(), owner_id=_actor(x_actor_id), created_at=_now(), **body.model_dump())
    _save("skill", skill)
    return skill


@app.get("/api/styles", response_model=list[Style])
def list_styles(x_actor_id: str | None = Header(default=None)) -> list[Style]:
    actor = _actor(x_actor_id)
    return [
        _actor_style(style, actor)
        for style in _all("style", Style)
        if style.owner_id == actor or style.visibility == Visibility.EVERYONE
    ]


@app.post("/api/styles", response_model=Style, status_code=status.HTTP_201_CREATED)
def create_style(body: StyleCreate, x_actor_id: str | None = Header(default=None)) -> Style:
    actor = _actor(x_actor_id)
    skill = _visible_skill(body.skill_id, actor)
    now = _now()
    style = Style(
        id=_id(), owner_id=actor, skill_version=skill.version,
        created_at=now, updated_at=now, **body.model_dump(mode="json"),
    )
    _save("style", style)
    return style


@app.get("/api/styles/{style_id}/export")
def export_style(style_id: str, x_actor_id: str | None = Header(default=None)) -> JSONResponse:
    """The creator explicitly shares a data-only skill snapshot with everyone."""
    actor = _actor(x_actor_id)
    style = _get("style", style_id, Style)
    if style is None:
        raise HTTPException(status_code=404, detail="Style not found")
    if style.owner_id != actor:
        raise HTTPException(status_code=403, detail="Only the style creator can export it")
    if style.visibility != Visibility.EVERYONE:
        raise HTTPException(status_code=409, detail="Choose Share with everyone before exporting this private style")
    skill = _get("skill", style.skill_id, Skill) if style.skill_id else None
    if style.needs_definition or skill is None:
        raise HTTPException(status_code=409, detail="Attach a saved skill before sharing this style")
    if skill.owner_id != actor:
        raise HTTPException(status_code=403, detail="Only the skill creator can export these instructions")
    try:
        bundle = PortableStyleFile.model_validate({
            "format": "cuberize-style", "format_version": 1, "shared_with": "everyone",
            "style": {"name": style.name, "category": style.category},
            "skill": {"name": skill.name, "instructions": skill.instructions, "description": skill.description},
            "provenance": {
                "style_name": style.name, "style_version": style.version,
                "skill_name": skill.name, "skill_version": skill.version, "exported_at": _now(),
            },
        })
    except ValidationError:
        raise HTTPException(status_code=409, detail="This style needs valid names and instructions before it can be shared") from None
    return JSONResponse(
        content=bundle.model_dump(mode="json"),
        headers={"Content-Disposition": 'attachment; filename="style.cuberize-style.json"', "Cache-Control": "no-store"},
    )


def _unique_json_object(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    result: dict[str, Any] = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Duplicate JSON key")
        result[key] = value
    return result


@app.post("/api/styles/import", response_model=Style, status_code=status.HTTP_201_CREATED)
async def import_style(request: Request, x_actor_id: str | None = Header(default=None)) -> Style:
    """Validate a bounded JSON file, then atomically create a private local copy."""
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            length = int(content_length)
        except ValueError:
            raise HTTPException(status_code=422, detail="Invalid style file size") from None
        if length < 0:
            raise HTTPException(status_code=422, detail="Invalid style file size")
        if length > PORTABLE_STYLE_MAX_BYTES:
            raise HTTPException(status_code=413, detail="Style files must be 256 KB or smaller")
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > PORTABLE_STYLE_MAX_BYTES:
            raise HTTPException(status_code=413, detail="Style files must be 256 KB or smaller")
        raw.extend(chunk)
    try:
        data = json.loads(raw.decode("utf-8-sig"), object_pairs_hook=_unique_json_object,
                          parse_constant=lambda _: (_ for _ in ()).throw(ValueError("Invalid JSON number")))
        bundle = PortableStyleFile.model_validate(data)
    except (ValueError, UnicodeError, RecursionError):
        raise HTTPException(status_code=422, detail="Invalid style file. Use a version 1 CubeRize style export with valid names and skill instructions.") from None
    actor = _actor(x_actor_id)
    now = _now()
    skill = Skill(id=_id(), owner_id=actor, created_at=now, **bundle.skill.model_dump())
    style = Style(
        id=_id(), name=bundle.style.name, category=bundle.style.category,
        skill_id=skill.id, skill_version=skill.version, owner_id=actor,
        visibility=Visibility.PRIVATE, created_at=now, updated_at=now,
        imported_from=bundle.provenance,
    )
    with _connect() as conn:
        conn.executemany(
            "INSERT INTO records(kind,id,payload) VALUES(?,?,?)",
            [(kind, record.id, record.model_dump_json()) for kind, record in (("skill", skill), ("style", style))],
        )
    return style


@app.patch("/api/styles/{style_id}", response_model=Style)
def patch_style(style_id: str, body: StylePatch, x_actor_id: str | None = Header(default=None)) -> Style:
    actor = _actor(x_actor_id)
    style = _get("style", style_id, Style)
    if style is None or (style.owner_id != actor and body.visibility is not None):
        raise HTTPException(status_code=404 if style is None else 403, detail="Only the style creator can change visibility")
    updates: dict[str, Any] = {}
    if body.visibility is not None:
        updates["visibility"] = body.visibility
    if body.favorite is not None:
        _save("favorite", {"id": f"{actor}:{style.id}", "favorite": body.favorite})
    if updates:
        updates["updated_at"] = _now()
        style = style.model_copy(update=updates)
        _save("style", style)
    return _actor_style(style, actor)


@app.put("/api/styles/{style_id}/skill", response_model=Style)
def replace_style_skill(style_id: str, body: ReplaceStyleSkill, x_actor_id: str | None = Header(default=None)) -> Style:
    actor = _actor(x_actor_id)
    style = _get("style", style_id, Style)
    if style is None:
        raise HTTPException(status_code=404, detail="Style not found")
    if style.owner_id != actor:
        raise HTTPException(status_code=403, detail="Only the style creator can update it")
    skill = _visible_skill(body.skill_id, actor)
    updated = style.model_copy(update={
        "skill_id": skill.id,
        "skill_version": skill.version,
        "needs_definition": False,
        "version": style.version + 1,
        "updated_at": _now(),
    })
    _save("style", updated)
    return _actor_style(updated, actor)


@app.post("/api/routines", response_model=Routine, status_code=status.HTTP_201_CREATED)
def create_routine(body: RoutineCreate, x_actor_id: str | None = Header(default=None)) -> Routine:
    actor = _actor(x_actor_id)
    _visible_style(body.style_id, actor)
    _validate_routine_setup(body)
    now = _now()
    routine = Routine(id=_id(), owner_id=actor, created_at=now, updated_at=now, **body.model_dump(mode="json"))
    _save("routine", routine)
    return routine


@app.get("/api/routines", response_model=list[Routine])
def list_routines(x_actor_id: str | None = Header(default=None)) -> list[Routine]:
    actor = _actor(x_actor_id)
    return [routine for routine in _all("routine", Routine) if routine.owner_id == actor]


def _validate_routine_setup(body: RoutineCreate) -> None:
    if body.schedule.enabled and str(body.schedule.source) != "idea_list":
        raise HTTPException(status_code=422, detail="Only the saved idea list is available as a routine source")
    if body.schedule.enabled and not any(idea.strip() for idea in body.ideas):
        raise HTTPException(status_code=422, detail="Add at least one idea before enabling this schedule")


@app.put("/api/routines/{routine_id}", response_model=Routine)
def update_routine(routine_id: str, body: RoutineCreate, x_actor_id: str | None = Header(default=None)) -> Routine:
    actor = _actor(x_actor_id)
    existing = _get("routine", routine_id, Routine)
    if existing is None or existing.owner_id != actor:
        raise HTTPException(status_code=404, detail="Routine not found")
    _visible_style(body.style_id, actor)
    _validate_routine_setup(body)
    ideas = [idea.strip() for idea in body.ideas if idea.strip()]
    previous_ideas = [idea.strip() for idea in existing.ideas if idea.strip()]
    updates = body.model_dump(mode="json")
    updates["ideas"] = ideas
    updates["idea_cursor"] = 0 if ideas != previous_ideas else min(existing.idea_cursor, len(ideas))
    updates["last_scheduled_on"] = existing.last_scheduled_on if body.schedule == existing.schedule else None
    updated = Routine.model_validate({**existing.model_dump(mode="python"), **updates, "updated_at": _now()})
    _save("routine", updated)
    return updated


def _validate_routine(routine_id: str | None, actor: str) -> Routine | None:
    if not routine_id:
        return None
    routine = _get("routine", routine_id, Routine)
    if routine is None or routine.owner_id != actor:
        raise HTTPException(status_code=404, detail="Routine not found")
    return routine


@app.post("/api/videos", response_model=Video, status_code=status.HTTP_201_CREATED)
def create_video(body: VideoCreate, x_actor_id: str | None = Header(default=None)) -> Video:
    actor = _actor(x_actor_id)
    style = _visible_style(body.style_id, actor)
    skill = _visible_skill(style.skill_id or "", actor)
    routine = _validate_routine(body.routine_id, actor)
    if routine and routine.style_id != style.id:
        raise HTTPException(status_code=422, detail="Routine and video must use the same style")
    video = Video(
        id=_id(), owner_id=actor, title=body.title, style_id=style.id,
        style_name_snapshot=style.name,
        video_format=body.video_format, routine_id=body.routine_id,
        skill_id_snapshot=skill.id, skill_version_snapshot=skill.version,
        skill_instructions_snapshot=skill.instructions,
        created_at=_now(),
    )
    _save("video", video)
    return video


@app.get("/api/videos", response_model=list[Video])
def list_videos(x_actor_id: str | None = Header(default=None)) -> list[Video]:
    actor = _actor(x_actor_id)
    return [video for video in _all("video", Video) if video.owner_id == actor]


def _start_workflow(body: WorkflowStart, actor: str) -> WorkflowRun:
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    routine = _validate_routine(body.routine_id, actor)
    style_id = routine.style_id if routine else body.style_id
    style = _visible_style(style_id, actor)
    if style.needs_definition or not style.skill_id:
        raise HTTPException(status_code=422, detail="Choose a style with a saved skill definition")
    skill = _visible_skill(style.skill_id, actor)
    prompt = body.prompt.strip() or (routine.prompt.strip() if routine else "")
    if not prompt:
        raise HTTPException(status_code=422, detail="A prompt is required")
    title = body.title.strip() or prompt[:80]
    now = _now()
    run_id, video_id = _id(), _id()
    run = WorkflowRun(
        id=run_id, owner_id=actor, title=title, video_format=body.video_format,
        style_id=style.id, style_version_snapshot=style.version,
        skill_id_snapshot=skill.id, skill_version_snapshot=skill.version,
        prompt=prompt, review_mode=body.review_mode, agent_mode=body.agent_mode,
        duration_seconds=body.duration_seconds,
        state=StageState.QUEUED,
        stages=[StageRecord(id=name) for name in STAGES],
        spaces_snapshot=routine.spaces if routine else [],
        video_id=video_id, created_at=now, updated_at=now,
    )
    video = Video(
        id=video_id, owner_id=actor, title=title, style_id=style.id,
        style_name_snapshot=style.name, video_format=body.video_format,
        routine_id=routine.id if routine else None,
        run_id=run.id, prompt=prompt,
        skill_id_snapshot=skill.id, skill_version_snapshot=skill.version,
        skill_instructions_snapshot=skill.instructions,
        duration_seconds=body.duration_seconds,
        status="building", created_at=now,
        channel=routine.channel if routine else "Main channel",
    )
    _save("run", run)
    _save("video", video)
    try:
        _workflow.submit(run.id)
    except Exception as exc:
        failed = run.model_copy(update={"state": StageState.FAILED, "error": f"Could not queue workflow: {exc}"})
        _save("run", failed)
        _save("video", video.model_copy(update={"status": "failed"}))
        return failed
    return run


@app.post("/api/runs", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def start_run(body: WorkflowStart, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    return _start_workflow(body, _actor(x_actor_id))


@app.get("/api/runs/{run_id}/agent-task", response_model=AgentTaskRecord)
def get_agent_task(run_id: str, x_actor_id: str | None = Header(default=None), assistant_identity: Literal["codex", "other"] | None = None) -> AgentTaskRecord:
    run = get_run(run_id, x_actor_id)
    if run.agent_mode != "assistant":
        raise HTTPException(status_code=409, detail="This workflow is using the configured provider")
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    task = _workflow.get_agent_task(run_id, assistant_identity)
    if task is None:
        raise HTTPException(status_code=404, detail="No assistant task is waiting")
    return task


@app.post("/api/runs/{run_id}/agent-output", response_model=WorkflowRun)
def submit_agent_output(run_id: str, body: AgentOutputInput, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = get_run(run_id, x_actor_id)
    if run.agent_mode != "assistant":
        raise HTTPException(status_code=409, detail="This workflow is using the configured provider")
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    try:
        return _workflow.submit_agent_output(run_id, body.request_id, body.output, body.assistant_identity)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from None


@app.post("/api/routines/{routine_id}/run", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def run_routine(
    routine_id: str,
    duration_seconds: float | None = None,
    x_actor_id: str | None = Header(default=None),
) -> WorkflowRun:
    actor = _actor(x_actor_id)
    routine = _validate_routine(routine_id, actor)
    assert routine is not None
    with _routine_lock:
        current = _get("routine", routine.id, Routine) or routine
        ideas = [idea.strip() for idea in current.ideas if idea.strip()]
        cursor = current.idea_cursor
        if ideas and cursor >= len(ideas):
            raise HTTPException(status_code=409, detail="This routine has no saved ideas left. Add more ideas to continue.")
        # Keep the pre-idea-queue fallback for routines created by older
        # versions. New routines are validated in the setup UI, but an
        # upgrade must not strand an existing empty-prompt routine.
        prompt = ideas[cursor] if ideas else current.prompt.strip() or f"Create a video for routine: {current.name}"
        if not prompt:
            raise HTTPException(status_code=409, detail="Add a saved idea before running this routine.")
        body = WorkflowStart(
            title=current.name,
            prompt=prompt,
            style_id=current.style_id,
            video_format=current.video_format,
            review_mode=current.review_mode,
            duration_seconds=duration_seconds or current.duration_seconds,
            routine_id=current.id,
        )
        run = _start_workflow(body, actor)
        _save("routine", current.model_copy(update={
            "idea_cursor": cursor + (1 if ideas else 0),
            "last_run_at": _now(),
            "scheduler_error": None,
            "updated_at": _now(),
        }))
        return run


def _run_scheduled_routine(routine: Routine, due: DueRoutine) -> None:
    """Queue one scheduled batch, or one catch-up video, from the finite idea list."""
    with _routine_lock:
        current = _get("routine", routine.id, Routine)
        if current is None or current.owner_id != routine.owner_id:
            return
        if current.last_scheduled_on and current.last_scheduled_on >= due.scheduled_on.isoformat():
            return
        update_at = _now()
        idea_list = [idea.strip() for idea in current.ideas if idea.strip()]
        cursor = current.idea_cursor
        remaining = max(0, len(idea_list) - cursor)
        count = min(due.count, remaining)
        if not count:
            _save("routine", current.model_copy(update={
                "last_scheduled_on": due.scheduled_on.isoformat(),
                "scheduler_error": "No saved ideas remain. Add more ideas to resume the schedule.",
                "updated_at": update_at,
            }))
            return
        # Persist the scheduled date before queueing. This prevents duplicate catch-ups
        # if the process restarts while a batch is being submitted.
        claimed = current.model_copy(update={
            "last_scheduled_on": due.scheduled_on.isoformat(),
            "idea_cursor": cursor + count,
            "last_run_at": update_at,
            "scheduler_error": None,
            "updated_at": update_at,
        })
        _save("routine", claimed)
        for idea in idea_list[cursor:cursor + count]:
            body = WorkflowStart(
                title=current.name,
                prompt=idea,
                style_id=current.style_id,
                video_format=current.video_format,
                review_mode=current.review_mode,
                duration_seconds=current.duration_seconds,
                routine_id=current.id,
            )
            try:
                _start_workflow(body, current.owner_id)
            except HTTPException as error:
                latest = _get("routine", current.id, Routine) or claimed
                _save("routine", latest.model_copy(update={
                    "scheduler_error": str(error.detail),
                    "updated_at": _now(),
                }))
                break


@app.get("/api/runs", response_model=list[WorkflowRun])
def list_runs(x_actor_id: str | None = Header(default=None)) -> list[WorkflowRun]:
    actor = _actor(x_actor_id)
    return [run for run in _all("run", WorkflowRun) if run.owner_id == actor]


@app.get("/api/runs/{run_id}", response_model=WorkflowRun)
def get_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = _get_run(run_id)
    if run is None or run.owner_id != _actor(x_actor_id):
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@app.post("/api/runs/{run_id}/guidance", response_model=WorkflowRun)
def guide_run(run_id: str, body: RunGuidanceInput, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = get_run(run_id, x_actor_id)
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    from .agents import active_config
    if run.agent_mode != "assistant" and not active_config().configured:
        raise HTTPException(status_code=409, detail="Connect an AI model before sending run direction.")
    try:
        return _workflow.add_guidance(run_id, body.message)
    except ValueError as error:
        raise HTTPException(status_code=409, detail=str(error)) from None


@app.post("/api/runs/{run_id}/approve", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def approve_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = get_run(run_id, x_actor_id)
    if run.state != StageState.WAITING_REVIEW:
        raise HTTPException(status_code=409, detail="Workflow is not waiting for review")
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    try:
        return _workflow.approve(run_id)
    except (RuntimeError, ValueError) as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from None


@app.post("/api/runs/{run_id}/stop", response_model=WorkflowRun)
def stop_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = get_run(run_id, x_actor_id)
    if run.state in {StageState.COMPLETE, StageState.FAILED, StageState.STOPPED}:
        return run
    if _workflow:
        _workflow.cancel(run_id)
        return get_run(run_id, x_actor_id)
    stopped_stages = [
        stage.model_copy(update={"state": StageState.STOPPED})
        if stage.state in {StageState.RUNNING, StageState.QUEUED, StageState.WAITING_REVIEW} else stage
        for stage in run.stages
    ]
    stopped = run.model_copy(update={"state": StageState.STOPPED, "stages": stopped_stages, "updated_at": _now()})
    _save("run", stopped)
    video = _get_video(run.video_id)
    if video:
        _save("video", video.model_copy(update={"status": "stopped"}))
    return stopped


@app.post("/api/runs/{run_id}/handoffs", response_model=HandoffAccepted)
def record_handoff(run_id: str, body: AgentHandoff, x_actor_id: str | None = Header(default=None)) -> HandoffAccepted:
    run = get_run(run_id, x_actor_id)
    if run.state in {StageState.STOPPED, StageState.FAILED, StageState.COMPLETE}:
        raise HTTPException(status_code=409, detail="Workflow is already terminal")
    if body.run_id != run_id or body.output.run_id != run_id:
        raise HTTPException(status_code=422, detail="Handoff and output must reference this run")
    if body.output.state != StageState.COMPLETE or body.from_stage not in STAGES or body.to_stage not in STAGES:
        raise HTTPException(status_code=422, detail="Invalid stage handoff")
    source = STAGES.index(body.from_stage)
    if source + 1 >= len(STAGES) or STAGES[source + 1] != body.to_stage or body.output.stage_id != body.from_stage:
        raise HTTPException(status_code=422, detail="Handoff must target the next stage")
    if run.stages[source].state == StageState.COMPLETE:
        if run.stages[source].result == body.output.result:
            return HandoffAccepted(message="This handoff was already recorded.", handoff=body)
        raise HTTPException(status_code=409, detail="Stage is already complete")
    if run.stages[source].state != StageState.RUNNING:
        raise HTTPException(status_code=409, detail="Source stage is not running")
    stages = list(run.stages)
    stages[source] = stages[source].model_copy(update={
        "state": StageState.COMPLETE,
        "result": body.output.result,
        "artifact_refs": body.output.artifact_refs,
    })
    stages[source + 1] = stages[source + 1].model_copy(update={"state": StageState.QUEUED})
    updated = run.model_copy(update={"stages": stages, "updated_at": _now()})
    _save("run", updated)
    handoff = body.model_copy(update={"created_at": body.created_at or _now()})
    _save("handoff", {"id": _id(), **handoff.model_dump(mode="json")})
    return HandoffAccepted(message="Stage handoff recorded.", handoff=handoff)


@app.put("/api/videos/{video_id}/scenes", response_model=Video)
def update_video_scenes(video_id: str, body: SceneUpdate, x_actor_id: str | None = Header(default=None)) -> Video:
    actor = _actor(x_actor_id)
    video = _get_video(video_id)
    if video is None or video.owner_id != actor:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.status == "building":
        raise HTTPException(status_code=409, detail="Stop or finish the active workflow before editing scenes")
    updated = video.model_copy(update={"scenes": body.scenes})
    _save("video", updated)
    return updated


@app.post("/api/videos/{video_id}/rebuild", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def rebuild_video(video_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    actor = _actor(x_actor_id)
    video = _get_video(video_id)
    if video is None or video.owner_id != actor:
        raise HTTPException(status_code=404, detail="Video not found")
    if video.status == "building":
        raise HTTPException(status_code=409, detail="Stop or finish the active workflow before rebuilding")
    if not video.run_id:
        raise HTTPException(status_code=409, detail="This video has no workflow to rebuild")
    run = _get_run(video.run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Workflow not found")
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    stages = [StageRecord(id=name) for name in STAGES]
    stages[0] = StageRecord(id="script", state=StageState.COMPLETE, result={"narration": video.prompt, "source": "user_prompt"})
    scenes = [scene.model_dump(mode="json") for scene in video.scenes]
    if not scenes:
        raise HTTPException(status_code=422, detail="Add or restore a scene plan before rebuilding")
    stages[1] = StageRecord(id="storyboard", state=StageState.COMPLETE, result={"scenes": scenes})
    updated_run = run.model_copy(update={"state": StageState.QUEUED, "stages": stages, "error": None, "updated_at": _now()})
    _save("run", updated_run)
    _save("video", video.model_copy(update={"status": "building", "output_url": None, "thumbnail_url": None}))
    _workflow.submit(run.id)
    return updated_run


def _owned_video(video_id: str, actor: str) -> Video:
    video = _get_video(video_id)
    if video is None or video.owner_id != actor:
        raise HTTPException(status_code=404, detail="Video not found")
    return video


@app.get("/api/videos/{video_id}/file")
def get_video_file(video_id: str, x_actor_id: str | None = Header(default=None)) -> FileResponse:
    video = _owned_video(video_id, _actor(x_actor_id))
    if video.status != "ready":
        raise HTTPException(status_code=409, detail="Video is not ready for download")
    path = (MEDIA_ROOT / video.id / "video.mp4").resolve()
    if not path.is_relative_to(MEDIA_ROOT.resolve()) or not path.is_file():
        raise HTTPException(status_code=404, detail="Rendered file not found")
    return FileResponse(path, media_type="video/mp4", filename=f"{video.title[:80]}.mp4")


@app.get("/api/videos/{video_id}/thumbnail")
def get_video_thumbnail(video_id: str, x_actor_id: str | None = Header(default=None)) -> FileResponse:
    video = _owned_video(video_id, _actor(x_actor_id))
    path = (MEDIA_ROOT / video.id / "thumbnail.png").resolve()
    if not path.is_relative_to(MEDIA_ROOT.resolve()) or not path.is_file():
        raise HTTPException(status_code=404, detail="Thumbnail not found")
    return FileResponse(path, media_type="image/png")


@app.post("/api/exports")
def request_export(body: ExportRequest, x_actor_id: str | None = Header(default=None)) -> dict[str, str]:
    video = _owned_video(body.video_id, _actor(x_actor_id))
    if video.status != "ready":
        raise HTTPException(status_code=409, detail="Video is not ready to export")
    from urllib.parse import quote
    from .exports import create_export
    try:
        export_id, path = create_export(video, body.options, MEDIA_ROOT)
    except FileNotFoundError:
        raise HTTPException(status_code=404, detail="Rendered file not found") from None
    except (RuntimeError, TimeoutError, OSError):
        raise HTTPException(status_code=503, detail="The export could not finish. Check FFmpeg and available disk space, then retry.") from None
    return {"download_url": f"/api/videos/{video.id}/exports/{export_id}/{quote(path.name)}", "filename": path.name}


@app.get("/api/videos/{video_id}/exports/{export_id}/{filename}")
def get_export_file(video_id: str, export_id: str, filename: str, x_actor_id: str | None = Header(default=None)) -> FileResponse:
    video = _owned_video(video_id, _actor(x_actor_id))
    root = (MEDIA_ROOT / video.id / "exports").resolve()
    path = (root / export_id / filename).resolve()
    if not path.is_relative_to(root) or not path.is_file() or path.suffix not in {".zip", ".mp4"}:
        raise HTTPException(status_code=404, detail="Export not found")
    return FileResponse(path, filename=path.name, media_type="application/zip" if path.suffix == ".zip" else "video/mp4")


# The Vite dev server remains the best edit/refresh loop. After `npm run build`,
# the same backend can also serve the static single-user app from the repository.
_frontend_static = Path(__file__).resolve().parent / "static"
if (_frontend_static / "index.html").is_file():
    app.mount("/", StaticFiles(directory=_frontend_static, html=True), name="frontend")
