"""Non-secret UI preferences stored independently of the changing loopback port."""

from typing import Any, Callable, Literal

from fastapi import APIRouter, Header
from pydantic import BaseModel, ConfigDict, Field


class AppearancePreferences(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    theme: Literal["dark", "light", "system"] = "dark"
    animations: bool = True
    gradient: bool = True
    strength: int = Field(default=55, ge=0, le=100)
    start: str = Field(default="#3d7f5e", pattern=r"^#[0-9a-fA-F]{6}$")
    end: str = Field(default="#3c6876", pattern=r"^#[0-9a-fA-F]{6}$")
    font: Literal["inter", "system", "arial", "georgia", "tahoma"] = "inter"


class AppearanceRecord(AppearancePreferences):
    id: str


def create_appearance_router(save: Callable[..., Any], get: Callable[..., Any], actor: Callable[..., str]) -> APIRouter:
    router = APIRouter(prefix="/api/preferences", tags=["appearance"])

    @router.get("/appearance", response_model=AppearancePreferences | None)
    def read_appearance(x_actor_id: str | None = Header(default=None)) -> AppearancePreferences | None:
        record = get("appearance", actor(x_actor_id), AppearanceRecord)
        if record is None:
            return None
        return AppearancePreferences.model_validate(record.model_dump(exclude={"id"}))

    @router.put("/appearance", response_model=AppearancePreferences)
    def save_appearance(preferences: AppearancePreferences, x_actor_id: str | None = Header(default=None)) -> AppearancePreferences:
        save("appearance", AppearanceRecord(id=actor(x_actor_id), **preferences.model_dump()))
        return preferences

    return router
