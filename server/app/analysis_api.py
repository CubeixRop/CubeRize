"""Reference-analysis routes; storage and local identity are injected by the app."""

from __future__ import annotations

import shutil
import threading
import uuid
from pathlib import Path
from typing import Any, Callable

from fastapi import APIRouter, Header, HTTPException, Request
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool

from .analysis import (
    MAX_FILE_BYTES, MAX_VIDEOS, AnalysisAsset, AnalysisError, AnalysisRequest, VideoAnalysis,
    build_analysis, fetch_public_video, inspect_video, sample_frames, validate_reference_set,
)

MAX_STORAGE_BYTES = 750 * 1024 * 1024


def create_analysis_router(
    media_root: Path,
    save_record: Callable[[str, Any], None],
    get_record: Callable[[str, str, type], Any],
    all_records: Callable[[str, type], list],
    actor_fn: Callable[[str | None], str],
) -> APIRouter:
    router = APIRouter(prefix="/api", tags=["reference analysis"])
    root = media_root / "references"
    operation = threading.Lock()

    def owned_asset(asset_id: str, actor: str) -> AnalysisAsset:
        asset = get_record("analysis_asset", asset_id, AnalysisAsset)
        if asset is None or asset.owner_id != actor:
            raise HTTPException(404, "Reference video not found")
        return asset

    def available_quota(actor: str) -> int:
        total = sum(item.size_bytes for item in all_records("analysis_asset", AnalysisAsset) if item.owner_id == actor)
        remaining = MAX_STORAGE_BYTES - total
        if remaining <= 0:
            raise HTTPException(413, "Reference storage is full (750 MB). Remove unused reference videos before adding more.")
        return min(MAX_FILE_BYTES, remaining)

    def register(asset_id: str, actor: str, filename: str) -> AnalysisAsset:
        folder = root / asset_id
        asset = inspect_video(folder / "source.bin", asset_id, actor, filename)
        sample_frames(folder / "source.bin", asset, folder / "frames")
        save_record("analysis_asset", asset)
        return asset

    @router.post("/analysis/assets", response_model=AnalysisAsset, status_code=201)
    async def upload_asset(request: Request, x_filename: str = Header(default="Reference video"), x_actor_id: str | None = Header(default=None)):
        actor = actor_fn(x_actor_id)
        if not operation.acquire(blocking=False):
            raise HTTPException(409, "A reference operation is already running. Try again when it finishes.")
        asset_id = str(uuid.uuid4())
        folder = root / asset_id
        complete = False
        try:
            max_bytes = available_quota(actor)
            length = request.headers.get("content-length")
            if length and (not length.isdigit() or int(length) > max_bytes):
                raise HTTPException(413, "Each reference video must be 150 MB or smaller.")
            folder.mkdir(parents=True, exist_ok=False)
            size = 0
            with (folder / "source.bin").open("wb") as target:
                async for chunk in request.stream():
                    size += len(chunk)
                    if size > max_bytes:
                        raise HTTPException(413, "Each reference video must be 150 MB or smaller.")
                    target.write(chunk)
            if not size:
                raise HTTPException(422, "Choose a non-empty reference video.")
            asset = await run_in_threadpool(register, asset_id, actor, x_filename)
            complete = True
            return asset
        except AnalysisError as error:
            raise HTTPException(422, str(error)) from None
        finally:
            if not complete:
                shutil.rmtree(folder, ignore_errors=True)
            operation.release()

    @router.get("/analysis/assets/{asset_id}/thumbnail")
    def asset_thumbnail(asset_id: str, x_actor_id: str | None = Header(default=None)):
        asset = owned_asset(asset_id, actor_fn(x_actor_id))
        thumbnail = root / asset.id / "frames" / "frame-0.jpg"
        if not thumbnail.is_file():
            raise HTTPException(404, "Reference thumbnail not found")
        return FileResponse(thumbnail, media_type="image/jpeg")

    @router.get("/analysis/assets/{asset_id}/frames/{frame_index}")
    def asset_frame(asset_id: str, frame_index: int, x_actor_id: str | None = Header(default=None)):
        asset = owned_asset(asset_id, actor_fn(x_actor_id))
        if frame_index < 0 or frame_index > 2:
            raise HTTPException(404, "Reference frame not found")
        frame = root / asset.id / "frames" / f"frame-{frame_index}.jpg"
        if not frame.is_file():
            raise HTTPException(404, "Reference frame not found")
        return FileResponse(frame, media_type="image/jpeg")

    @router.get("/analysis/assets", response_model=list[AnalysisAsset])
    def list_assets(x_actor_id: str | None = Header(default=None)):
        actor = actor_fn(x_actor_id)
        return [item for item in all_records("analysis_asset", AnalysisAsset) if item.owner_id == actor]

    @router.post("/analyses", response_model=VideoAnalysis, status_code=201)
    def analyze(body: AnalysisRequest, x_actor_id: str | None = Header(default=None)):
        actor = actor_fn(x_actor_id)
        if not 1 <= len(body.asset_ids) + len(body.urls) <= MAX_VIDEOS:
            raise HTTPException(422, "Choose between one and five videos.")
        if len(set(body.asset_ids)) != len(body.asset_ids):
            raise HTTPException(422, "Choose each reference video only once.")
        if not operation.acquire(blocking=False):
            raise HTTPException(409, "A reference operation is already running. Try again when it finishes.")
        # Newly fetched media is rolled back if any reference fails. Previously
        # uploaded references remain available for the user to retry.
        downloads: list[tuple[Path, AnalysisAsset]] = []
        keep = False
        try:
            assets = [owned_asset(asset_id, actor) for asset_id in body.asset_ids]
            if assets:
                validate_reference_set(assets)
            pending_bytes = 0
            for url in body.urls:
                max_bytes = available_quota(actor) - pending_bytes
                if max_bytes <= 0:
                    raise HTTPException(413, "Reference storage is full (750 MB). Remove unused reference videos before adding more.")
                asset_id = str(uuid.uuid4())
                folder = root / asset_id
                folder.mkdir(parents=True, exist_ok=False)
                try:
                    filename = fetch_public_video(url, folder / "source.bin", max_bytes=max_bytes)
                    asset = inspect_video(folder / "source.bin", asset_id, actor, filename)
                    sample_frames(folder / "source.bin", asset, folder / "frames")
                except BaseException:
                    shutil.rmtree(folder, ignore_errors=True)
                    raise
                downloads.append((folder, asset))
                assets.append(asset)
                pending_bytes += asset.size_bytes
                validate_reference_set(assets)
            analysis = build_analysis(str(uuid.uuid4()), actor, assets, root, body.focus)
            for _, asset in downloads:
                save_record("analysis_asset", asset)
            save_record("analysis", analysis)
            keep = True
            return analysis
        except AnalysisError as error:
            raise HTTPException(422, str(error)) from None
        finally:
            if not keep:
                for folder, _ in downloads:
                    shutil.rmtree(folder, ignore_errors=True)
            operation.release()

    @router.get("/analyses", response_model=list[VideoAnalysis])
    def list_analyses(x_actor_id: str | None = Header(default=None)):
        actor = actor_fn(x_actor_id)
        return list(reversed([item for item in all_records("analysis", VideoAnalysis) if item.owner_id == actor]))

    @router.get("/analyses/{analysis_id}", response_model=VideoAnalysis)
    def read_analysis(analysis_id: str, x_actor_id: str | None = Header(default=None)):
        record = get_record("analysis", analysis_id, VideoAnalysis)
        if record is None or record.owner_id != actor_fn(x_actor_id):
            raise HTTPException(404, "Analysis not found")
        return record

    return router
