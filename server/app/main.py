"""Loopback-first CubeRize API and durable local production workflow."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, TypeVar

from fastapi import FastAPI, Header, HTTPException, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from .schemas import (
    AgentHandoff,
    ExportRequest,
    HandoffAccepted,
    ReplaceStyleSkill,
    Routine,
    RoutineCreate,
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
from .workflow import STAGES, WorkflowManager

T = TypeVar("T")
MEDIA_ROOT = Path(__file__).resolve().parents[1] / "media"
_workflow: WorkflowManager | None = None


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _id() -> str:
    return str(uuid.uuid4())


def _db_path() -> Path:
    configured = os.environ.get("CUBERIZE_DB_PATH")
    return Path(configured) if configured else Path(__file__).resolve().parents[1] / "cuberize.db"


def _connect() -> sqlite3.Connection:
    path = _db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=15)
    conn.execute("PRAGMA busy_timeout=15000")
    conn.execute(
        "CREATE TABLE IF NOT EXISTS records ("
        "kind TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, "
        "PRIMARY KEY (kind, id))"
    )
    return conn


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
    """Seed usable local data without inventing definitions for named references."""
    _connect().close()
    now = _now()
    if not _all("skill", Skill):
        skill = Skill(
            id="skill-illustrated-storyboard",
            name="Illustrated storyboard",
            instructions=(
                "Treat the supplied text as narration. Break it into clear visual scenes. "
                "For each scene describe a visible object and a simple action. Keep the "
                "opening object-first. Use legible contrast and avoid white text on a black field."
            ),
            description="A basic local skill for turning narration into a scene plan.",
            owner_id="local-user",
            created_at=now,
        )
        _save("skill", skill)
        _save("style", Style(
            id="style-illustrated-storyboard",
            name="Illustrated storyboard",
            skill_id=skill.id,
            skill_version=skill.version,
            owner_id="local-user",
            visibility=Visibility.PRIVATE,
            category="Illustrated",
            created_at=now,
            updated_at=now,
        ))
    existing_ids = {style.id for style in _all("style", Style)}
    for style_id, name in (("style-zach-d-films", "Zach D Films"), ("style-rick-clips", "Rick Clips")):
        if style_id not in existing_ids:
            _save("style", Style(
                id=style_id,
                name=name,
                owner_id="local-user",
                visibility=Visibility.EVERYONE,
                needs_definition=True,
                created_at=now,
                updated_at=now,
            ))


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
    global _workflow
    _initialize()
    _recover_interrupted()
    _workflow = WorkflowManager(_get_run, _get_video, _save, _save, MEDIA_ROOT)
    try:
        yield
    finally:
        _workflow.close(wait=False)
        _workflow = None


app = FastAPI(
    title="CubeRize API",
    version="0.2.0",
    description="Local single-user video production app. Bind the server to loopback only.",
    lifespan=lifespan,
)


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
    now = _now()
    routine = Routine(id=_id(), owner_id=actor, created_at=now, updated_at=now, **body.model_dump(mode="json"))
    _save("routine", routine)
    return routine


@app.get("/api/routines", response_model=list[Routine])
def list_routines(x_actor_id: str | None = Header(default=None)) -> list[Routine]:
    actor = _actor(x_actor_id)
    return [routine for routine in _all("routine", Routine) if routine.owner_id == actor]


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
        prompt=prompt, review_mode=body.review_mode,
        duration_seconds=body.duration_seconds,
        state=StageState.QUEUED,
        stages=[StageRecord(id=name) for name in STAGES],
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


@app.post("/api/routines/{routine_id}/run", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def run_routine(
    routine_id: str,
    duration_seconds: float = 30,
    x_actor_id: str | None = Header(default=None),
) -> WorkflowRun:
    actor = _actor(x_actor_id)
    routine = _validate_routine(routine_id, actor)
    assert routine is not None
    body = WorkflowStart(
        title=routine.name,
        prompt=routine.prompt or f"Create a video for routine: {routine.name}",
        style_id=routine.style_id,
        video_format=routine.video_format,
        review_mode=routine.review_mode,
        duration_seconds=duration_seconds,
        routine_id=routine.id,
    )
    return _start_workflow(body, actor)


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


@app.post("/api/runs/{run_id}/approve", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def approve_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = get_run(run_id, x_actor_id)
    if run.state != StageState.WAITING_REVIEW:
        raise HTTPException(status_code=409, detail="Workflow is not waiting for review")
    if _workflow is None:
        raise HTTPException(status_code=503, detail="Workflow worker is not ready")
    queued = run.model_copy(update={"state": StageState.QUEUED, "updated_at": _now()})
    _save("run", queued)
    try:
        _workflow.submit(run_id)
    except RuntimeError as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    return queued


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
    path = MEDIA_ROOT / video.id / "video.mp4"
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Rendered file not found")
    return {"download_url": f"/api/videos/{video.id}/file", "filename": f"{video.title[:80]}.mp4"}


# The Vite dev server remains the best edit/refresh loop. After `npm run build`,
# the same backend can also serve the static single-user app from the repository.
_frontend_static = Path(__file__).resolve().parent / "static"
if (_frontend_static / "index.html").is_file():
    app.mount("/", StaticFiles(directory=_frontend_static, html=True), name="frontend")
