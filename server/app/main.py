"""Local API shell for CubeRize; production integrations intentionally remain adapters."""

from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, TypeVar

from fastapi import FastAPI, Header, HTTPException, status

from .schemas import (
    AgentHandoff,
    ExportRequest,
    HandoffAccepted,
    ReplaceStyleSkill,
    Routine,
    RoutineCreate,
    Skill,
    SkillCreate,
    StageState,
    Style,
    StyleCreate,
    Video,
    VideoCreate,
    WorkflowRun,
    WorkflowStart,
)

T = TypeVar("T")
app = FastAPI(title="CubeRize API", version="0.1.0", description=(
    "Local prototype API. Agent execution, AI providers, media rendering, "
    "and production authentication are not implemented."
))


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
    conn = sqlite3.connect(path, timeout=10)
    conn.execute(
        "CREATE TABLE IF NOT EXISTS records ("
        "kind TEXT NOT NULL, id TEXT NOT NULL, payload TEXT NOT NULL, "
        "PRIMARY KEY (kind, id))"
    )
    return conn


def _dump(value: Any) -> str:
    if hasattr(value, "model_dump"):
        value = value.model_dump(mode="json")
    return json.dumps(value, ensure_ascii=False)


def _save(kind: str, value: Any) -> None:
    data = value.model_dump(mode="json") if hasattr(value, "model_dump") else value
    with _connect() as conn:
        conn.execute(
            "INSERT INTO records(kind,id,payload) VALUES(?,?,?) "
            "ON CONFLICT(kind,id) DO UPDATE SET payload=excluded.payload",
            (kind, data["id"], _dump(data)),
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
    """Development identity only; never treat this caller-controlled header as auth."""
    return (x_actor_id or "local-user").strip() or "local-user"


def _visible_skill(skill_id: str, actor_id: str) -> Skill:
    skill = _get("skill", skill_id, Skill)
    if skill is None:
        raise HTTPException(status_code=404, detail="Skill not found")
    # Skills are currently creator-private. A skill catalog/sharing model is unresolved.
    if skill.owner_id != actor_id:
        raise HTTPException(status_code=403, detail="Only the skill creator can use this skill")
    return skill


def _visible_style(style_id: str, actor_id: str) -> Style:
    style = _get("style", style_id, Style)
    if style is None:
        raise HTTPException(status_code=404, detail="Style not found")
    if style.owner_id != actor_id and style.visibility != "everyone":
        raise HTTPException(status_code=404, detail="Style not found")
    return style


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok", "mode": "prototype"}


@app.get("/api/skills", response_model=list[Skill])
def list_skills(x_actor_id: str | None = Header(default=None)) -> list[Skill]:
    actor = _actor(x_actor_id)
    return [skill for skill in _all("skill", Skill) if skill.owner_id == actor]


@app.post("/api/skills", response_model=Skill, status_code=status.HTTP_201_CREATED)
def create_skill(body: SkillCreate, x_actor_id: str | None = Header(default=None)) -> Skill:
    skill = Skill(id=_id(), owner_id=_actor(x_actor_id), created_at=_now(), **body.model_dump())
    _save("skill", skill)
    return skill


@app.get("/api/styles", response_model=list[Style])
def list_styles(x_actor_id: str | None = Header(default=None)) -> list[Style]:
    actor = _actor(x_actor_id)
    return [style for style in _all("style", Style)
            if style.owner_id == actor or style.visibility == "everyone"]


@app.post("/api/styles", response_model=Style, status_code=status.HTTP_201_CREATED)
def create_style(body: StyleCreate, x_actor_id: str | None = Header(default=None)) -> Style:
    actor = _actor(x_actor_id)
    skill = _visible_skill(body.skill_id, actor)
    now = _now()
    style = Style(
        id=_id(), owner_id=actor, skill_version=skill.version,
        created_at=now, updated_at=now, **body.model_dump(mode="json")
    )
    _save("style", style)
    return style


@app.put("/api/styles/{style_id}/skill", response_model=Style)
def replace_style_skill(
    style_id: str,
    body: ReplaceStyleSkill,
    x_actor_id: str | None = Header(default=None),
) -> Style:
    """Point a creator-owned style at another skill; routines resolve it dynamically.

    Existing videos keep their separate skill/version snapshot.
    """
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
        "version": style.version + 1,
        "updated_at": _now(),
    })
    _save("style", updated)
    return updated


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


@app.post("/api/videos", response_model=Video, status_code=status.HTTP_201_CREATED)
def create_video(body: VideoCreate, x_actor_id: str | None = Header(default=None)) -> Video:
    actor = _actor(x_actor_id)
    style = _visible_style(body.style_id, actor)
    skill = _get("skill", style.skill_id, Skill)
    if skill is None:
        raise HTTPException(status_code=409, detail="Style references a missing skill")
    if body.routine_id:
        routine = _get("routine", body.routine_id, Routine)
        if routine is None or (routine.owner_id != actor and style.owner_id != actor):
            raise HTTPException(status_code=404, detail="Routine not found")
        if routine.style_id != style.id:
            raise HTTPException(status_code=422, detail="Routine and video must use the same style")
    video = Video(
        id=_id(), owner_id=actor, title=body.title, style_id=style.id,
        video_format=body.video_format, routine_id=body.routine_id,
        skill_id_snapshot=skill.id, skill_version_snapshot=skill.version,
        created_at=_now(),
    )
    _save("video", video)
    return video


@app.get("/api/videos", response_model=list[Video])
def list_videos(x_actor_id: str | None = Header(default=None)) -> list[Video]:
    actor = _actor(x_actor_id)
    return [video for video in _all("video", Video) if video.owner_id == actor]


@app.post("/api/runs", response_model=WorkflowRun, status_code=status.HTTP_202_ACCEPTED)
def start_run(body: WorkflowStart, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    """Create a queued run record; no agent provider is invoked by this prototype."""
    actor = _actor(x_actor_id)
    style = _visible_style(body.style_id, actor)
    skill = _get("skill", style.skill_id, Skill)
    if skill is None:
        raise HTTPException(status_code=409, detail="Style references a missing skill")
    now = _now()
    stage_names = ["script", "storyboard", "visuals", "audio", "assembly", "qa"]
    run = WorkflowRun(
        id=_id(), owner_id=actor, title=body.title, video_format=body.video_format,
        style_id=style.id, style_version_snapshot=style.version,
        skill_id_snapshot=skill.id, skill_version_snapshot=skill.version,
        prompt=body.prompt, review_mode=body.review_mode,
        state=StageState.QUEUED,
        stages=[{"id": name, "state": StageState.QUEUED.value, "artifact_refs": []}
                for name in stage_names],
        created_at=now, updated_at=now,
    )
    _save("run", run)
    return run


@app.get("/api/runs/{run_id}", response_model=WorkflowRun)
def get_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    run = _get("run", run_id, WorkflowRun)
    if run is None or run.owner_id != _actor(x_actor_id):
        raise HTTPException(status_code=404, detail="Run not found")
    return run


@app.post("/api/runs/{run_id}/handoffs", response_model=HandoffAccepted)
def record_handoff(
    run_id: str,
    body: AgentHandoff,
    x_actor_id: str | None = Header(default=None),
) -> HandoffAccepted:
    """Validate and persist a stage handoff; this records data, not agent execution."""
    run = _get("run", run_id, WorkflowRun)
    if run is None or run.owner_id != _actor(x_actor_id):
        raise HTTPException(status_code=404, detail="Run not found")
    if body.run_id != run_id or body.output.run_id != run_id:
        raise HTTPException(status_code=422, detail="Handoff and output must reference this run")
    if body.output.state != StageState.COMPLETE:
        raise HTTPException(status_code=422, detail="A handoff requires a completed stage output")
    names = [stage["id"] for stage in run.stages]
    if body.from_stage not in names or body.to_stage not in names:
        raise HTTPException(status_code=422, detail="Unknown stage")
    source_index = names.index(body.from_stage)
    if source_index + 1 >= len(names) or names[source_index + 1] != body.to_stage:
        raise HTTPException(status_code=422, detail="Handoff must target the next stage")
    if body.output.stage_id != body.from_stage:
        raise HTTPException(status_code=422, detail="Output stage does not match handoff source")
    stages = [dict(stage) for stage in run.stages]
    stages[source_index] = {
        **stages[source_index], "state": StageState.COMPLETE.value,
        "artifact_refs": body.output.artifact_refs,
    }
    stages[source_index + 1] = {**stages[source_index + 1], "state": StageState.QUEUED.value}
    accepted = body.model_copy(update={"created_at": _now()})
    _save("handoff", {"id": _id(), **accepted.model_dump(mode="json")})
    updated = run.model_copy(update={"stages": stages, "updated_at": _now()})
    _save("run", updated)
    return HandoffAccepted(message="Handoff recorded; the next stage has not been executed.", handoff=accepted)


@app.post("/api/runs/{run_id}/stop", response_model=WorkflowRun)
def stop_run(run_id: str, x_actor_id: str | None = Header(default=None)) -> WorkflowRun:
    """Mark a prototype run stopped; no external workers are cancelled."""
    run = _get("run", run_id, WorkflowRun)
    if run is None or run.owner_id != _actor(x_actor_id):
        raise HTTPException(status_code=404, detail="Run not found")
    stopped_stages = [
        {**stage, "state": StageState.STOPPED.value}
        if stage["state"] in (StageState.QUEUED.value, StageState.RUNNING.value) else stage
        for stage in run.stages
    ]
    stopped = run.model_copy(update={"state": StageState.STOPPED, "stages": stopped_stages, "updated_at": _now()})
    _save("run", stopped)
    return stopped


@app.post("/api/exports", status_code=status.HTTP_501_NOT_IMPLEMENTED)
def request_export(body: ExportRequest, x_actor_id: str | None = Header(default=None)) -> dict[str, str]:
    """The export request contract exists, but no encoder/provider is configured."""
    actor = _actor(x_actor_id)
    video = _get("video", body.video_id, Video)
    if video is None or video.owner_id != actor:
        raise HTTPException(status_code=404, detail="Video not found")
    raise HTTPException(
        status_code=status.HTTP_501_NOT_IMPLEMENTED,
        detail="Export is a prototype adapter point; video encoding is not configured.",
    )
