"""Versioned API contracts used by the local CubeRize application."""

from __future__ import annotations

from datetime import datetime
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, model_validator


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
    WAITING_AGENT = "waiting_agent"
    COMPLETE = "complete"
    FAILED = "failed"
    STOPPED = "stopped"


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", use_enum_values=True)


class AgentConnection(APIModel):
    base_url: str = Field(min_length=1, max_length=2048)
    model: str = Field(min_length=1, max_length=200)
    api_key: SecretStr = Field(default_factory=lambda: SecretStr(""))


class AgentModelChoice(APIModel):
    model: str = Field(min_length=1, max_length=200)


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


class StyleProvenance(APIModel):
    """Unverified origin labels carried with an imported, independent copy."""
    style_name: str = Field(min_length=1, max_length=120)
    style_version: int = Field(ge=1, le=1_000_000, strict=True)
    skill_name: str = Field(min_length=1, max_length=120)
    skill_version: int = Field(ge=1, le=1_000_000, strict=True)
    exported_at: datetime


class PortableStyleDefinition(APIModel):
    name: str = Field(min_length=1, max_length=120)
    category: str = Field(default="", max_length=80)


class PortableStyleFile(APIModel):
    """Data-only portable format: no IDs, executable hooks, media, or paths."""
    format: Literal["cuberize-style"]
    format_version: int = Field(ge=1, le=1, strict=True)
    shared_with: Literal["everyone"]
    style: PortableStyleDefinition
    skill: SkillCreate
    provenance: StyleProvenance

    @model_validator(mode="after")
    def validate_nonblank_text(self) -> "PortableStyleFile":
        values = (self.style.name, self.skill.name, self.skill.instructions,
                  self.provenance.style_name, self.provenance.skill_name)
        if any(not value.strip() for value in values):
            raise ValueError("Style names and skill instructions cannot be blank")
        return self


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
    imported_from: StyleProvenance | None = None


class ReplaceStyleSkill(APIModel):
    skill_id: str


class StylePatch(APIModel):
    visibility: Visibility | None = None
    favorite: bool | None = None


class RoutineSource(StrEnum):
    IDEA_LIST = "idea_list"
    RECORDINGS_FOLDER = "recordings_folder"
    CHANNEL_MANAGER = "channel_manager"


class RoutineSchedule(APIModel):
    enabled: bool = False
    days: list[int] = Field(default_factory=list, max_length=7)
    local_time: str = Field(default="09:00", pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    per_day: Literal[1, 2, 3] = 1
    source: RoutineSource = RoutineSource.IDEA_LIST
    timezone: str = Field(default="UTC", min_length=1, max_length=120)

    @model_validator(mode="after")
    def validate_values(self) -> "RoutineSchedule":
        from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

        if any(day < 0 or day > 6 for day in self.days) or len(self.days) != len(set(self.days)):
            raise ValueError("Schedule days must be unique weekday numbers from 0 (Monday) to 6 (Sunday)")
        if self.enabled and not self.days:
            raise ValueError("Select at least one weekday for an enabled schedule")
        try:
            ZoneInfo(self.timezone)
        except (ZoneInfoNotFoundError, ValueError) as error:
            raise ValueError("Schedule timezone must be a valid IANA timezone") from error
        return self


class AgentMode(APIModel):
    effort: Literal["auto", "none", "minimal", "low", "medium", "high", "xhigh", "max"] = "auto"
    thinking: Literal["auto", "adaptive", "between_tools", "disabled", "enabled"] = "auto"
    budget_tokens: int = Field(default=2048, ge=1024, le=16000)


class RoutineSpace(APIModel):
    id: str = Field(min_length=1, max_length=80, pattern=r"^[a-zA-Z0-9_-]+$")
    name: str = Field(min_length=1, max_length=100)
    agent_instructions: dict[str, str] = Field(default_factory=dict)
    agent_modes: dict[str, AgentMode] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_instructions(self) -> "RoutineSpace":
        if set(self.agent_instructions) - {"script", "storyboard", "visuals", "audio", "assembly", "qa"}:
            raise ValueError("Unknown agent role")
        if any(len(text) > 4000 for text in self.agent_instructions.values()):
            raise ValueError("Agent instructions must be at most 4000 characters each")
        if set(self.agent_modes) - {"script", "storyboard", "visuals"}:
            raise ValueError("Only model agents have effort or thinking controls")
        return self


class RoutineCreate(APIModel):
    name: str = Field(min_length=1, max_length=120)
    style_id: str
    video_format: VideoFormat
    prompt: str = Field(default="", max_length=12_000)
    review_mode: ReviewMode = ReviewMode.KEY_STAGES
    duration_seconds: float = Field(default=30, ge=8, le=1800)
    ideas: list[str] = Field(default_factory=list, max_length=200)
    schedule: RoutineSchedule = Field(default_factory=RoutineSchedule)
    channel: str = Field(default="Main channel", min_length=1, max_length=120)
    spaces: list[RoutineSpace] = Field(default_factory=list, max_length=8)

    @model_validator(mode="after")
    def validate_spaces(self) -> "RoutineCreate":
        ids = [space.id for space in self.spaces]
        if len(ids) != len(set(ids)):
            raise ValueError("Production space IDs must be unique")
        if any(not space.name.strip() for space in self.spaces):
            raise ValueError("Production spaces need a name")
        return self


class Routine(APIModel):
    id: str
    owner_id: str
    name: str
    style_id: str
    video_format: VideoFormat
    prompt: str = ""
    review_mode: ReviewMode = ReviewMode.KEY_STAGES
    duration_seconds: float = 30
    ideas: list[str] = Field(default_factory=list)
    schedule: RoutineSchedule = Field(default_factory=RoutineSchedule)
    channel: str = "Main channel"
    spaces: list[RoutineSpace] = Field(default_factory=list)
    idea_cursor: int = 0
    last_scheduled_on: str | None = None
    last_run_at: datetime | None = None
    scheduler_error: str | None = None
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
    agent_mode: Literal["provider", "assistant"] = "provider"


class AgentTaskRecord(APIModel):
    id: str
    run_id: str
    stage_id: str
    system: str
    user: str
    max_tokens: int
    requested_mode: AgentMode = Field(default_factory=AgentMode)
    mode_application: Literal["host-controlled"] = "host-controlled"
    expected_output: str
    status: Literal["pending", "submitted"] = "pending"
    output: str | None = None
    assistant_identity: Literal["codex", "other"] | None = None


class AgentOutputInput(APIModel):
    request_id: str = Field(min_length=1, max_length=100)
    output: str = Field(min_length=1, max_length=40000)
    assistant_identity: Literal["codex", "other"] | None = None


class StageRecord(APIModel):
    id: str
    state: StageState = StageState.QUEUED
    artifact_refs: list[str] = Field(default_factory=list)
    result: dict[str, Any] = Field(default_factory=dict)
    error: str | None = None
    assistant_identity: Literal["codex", "other"] | None = None


class RunGuidanceInput(APIModel):
    message: str = Field(min_length=1, max_length=4000)


class RunGuidanceMessage(APIModel):
    id: str
    message: str
    created_at: datetime
    applies_from_stage: str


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
    agent_mode: Literal["provider", "assistant"] = "provider"
    duration_seconds: float = 30
    state: StageState
    stages: list[StageRecord]
    guidance: list[RunGuidanceMessage] = Field(default_factory=list)
    spaces_snapshot: list[RoutineSpace] = Field(default_factory=list)
    video_id: str
    error: str | None = None
    created_at: datetime
    updated_at: datetime


class HandoffAccepted(APIModel):
    accepted: bool = True
    message: str
    handoff: AgentHandoff


class ExportOptions(APIModel):
    filename: str = Field(default="", max_length=120)
    format: Literal["original", "vertical"] = "original"
    resolution: Literal["native", "4k"] = "native"
    captions: bool = False
    audio: bool = False
    shots: bool = False


class ExportRequest(APIModel):
    video_id: str
    container: str = Field(default="mp4", pattern=r"^mp4$")
    options: ExportOptions = Field(default_factory=ExportOptions)
