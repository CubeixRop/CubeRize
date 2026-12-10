"""Versioned API contracts used by the local CubeRize application."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class Visibility(StrEnum):
    PRIVATE = "private"
    EVERYONE = "everyone"


class VideoFormat(StrEnum):
    SHORT = "short"
    LONG = "long"


class ReviewMode(StrEnum):
    EACH_STAGE = "each_stage"
    KEY_STAGES = "key_stages"
    HANDS_OFF = "hands_off"


class StageState(StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    WAITING_REVIEW = "waiting_review"
    COMPLETE = "complete"
    FAILED = "failed"
    STOPPED = "stopped"


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", use_enum_values=True)


class SkillCreate(APIModel):
    name: str = Field(min_length=1, max_length=120)
    instructions: str = Field(min_length=1, max_length=40_000)
    description: str = Field(default="", max_length=1000)


class Skill(APIModel):
    id: str
    name: str
    instructions: str
    description: str = ""
    owner_id: str
    version: int = 1
    created_at: datetime


class StyleCreate(APIModel):
    name: str = Field(min_length=1, max_length=120)
    skill_id: str
    visibility: Visibility = Visibility.PRIVATE
    category: str = Field(default="", max_length=80)


class Style(APIModel):
    id: str
    name: str
    skill_id: str | None = None
    skill_version: int = 1
    owner_id: str
    visibility: Visibility
    category: str = ""
    version: int = 1
    favorite: bool = False
    needs_definition: bool = False
    created_at: datetime
    updated_at: datetime


class ReplaceStyleSkill(APIModel):
    skill_id: str


class StylePatch(APIModel):
    visibility: Visibility | None = None
    favorite: bool | None = None


class RoutineCreate(APIModel):
    name: str = Field(min_length=1, max_length=120)
    style_id: str
    video_format: VideoFormat
    prompt: str = Field(default="", max_length=12_000)
    review_mode: ReviewMode = ReviewMode.KEY_STAGES


class Routine(APIModel):
    id: str
    owner_id: str
    name: str
    style_id: str
    video_format: VideoFormat
    prompt: str = ""
    review_mode: ReviewMode = ReviewMode.KEY_STAGES
    created_at: datetime
    updated_at: datetime


class VideoCreate(APIModel):
    title: str = Field(min_length=1, max_length=200)
    style_id: str
    video_format: VideoFormat
    routine_id: str | None = None


class Scene(APIModel):
    id: str = Field(min_length=1, max_length=120)
    narration: str = Field(default="", max_length=8000)
    visual: str = Field(default="", max_length=8000)
    duration_seconds: float = Field(default=4.0, ge=0.25, le=1800.0)


class Video(APIModel):
    id: str
    owner_id: str
    title: str
    style_id: str
    video_format: VideoFormat
    routine_id: str | None = None
    run_id: str | None = None
    prompt: str = ""
    style_name_snapshot: str = ""
    skill_id_snapshot: str
    skill_version_snapshot: int
    skill_instructions_snapshot: str = ""
    scenes: list[Scene] = Field(default_factory=list)
    duration_seconds: float = 0
    status: str = "building"
    output_url: str | None = None
    thumbnail_url: str | None = None
    channel: str = "Main channel"
    created_at: datetime


class SceneUpdate(APIModel):
    scenes: list[Scene] = Field(min_length=1, max_length=120)


class AgentStageInput(APIModel):
    schema_version: int = 1
    run_id: str
    stage_id: str
    brief: dict[str, Any] = Field(default_factory=dict)
    artifact_refs: list[str] = Field(default_factory=list)
    prior_stage_output: dict[str, Any] | None = None


class AgentStageOutput(APIModel):
    schema_version: int = 1
    run_id: str
    stage_id: str
    state: StageState
    artifact_refs: list[str] = Field(default_factory=list)
    result: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None


class AgentHandoff(APIModel):
    schema_version: int = 1
    run_id: str
    from_stage: str
    to_stage: str
    output: AgentStageOutput
    created_at: datetime | None = None


class WorkflowStart(APIModel):
    title: str = Field(min_length=1, max_length=200)
    video_format: VideoFormat
    style_id: str
    prompt: str = Field(min_length=1, max_length=12_000)
    review_mode: ReviewMode = ReviewMode.KEY_STAGES
    duration_seconds: float = Field(default=30, ge=8, le=1800)
    routine_id: str | None = None


class StageRecord(APIModel):
    id: str
    state: StageState = StageState.QUEUED
    artifact_refs: list[str] = Field(default_factory=list)
    result: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None


class WorkflowRun(APIModel):
    id: str
    owner_id: str
    title: str
    video_format: VideoFormat
    style_id: str
    style_version_snapshot: int
    skill_id_snapshot: str
    skill_version_snapshot: int
    prompt: str
    review_mode: ReviewMode
    duration_seconds: float = 30
    state: StageState
    stages: list[StageRecord]
    video_id: str
    error: str | None = None
    created_at: datetime
    updated_at: datetime


class HandoffAccepted(APIModel):
    accepted: bool = True
    message: str
    handoff: AgentHandoff


class ExportRequest(APIModel):
    video_id: str
    container: str = Field(default="mp4", pattern=r"^mp4$")
    options: dict[str, Any] = Field(default_factory=dict)
