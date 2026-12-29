"""Local export bundles derived from the finished video and its scene timings."""

from __future__ import annotations

import re
import shutil
import uuid
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from .engine import invoke
from .schemas import ExportOptions, Video


def safe_name(name: str) -> str:
    cleaned = re.sub(r"[^\w .-]", "_", name, flags=re.UNICODE).strip(". ")[:80]
    if not cleaned or cleaned.split(".")[0].upper() in {
        "CON", "PRN", "AUX", "NUL", *(f"COM{i}" for i in range(1, 10)), *(f"LPT{i}" for i in range(1, 10)),
    }:
        cleaned = "CubeRize-video"
    return cleaned


def srt_time(seconds: float) -> str:
    milliseconds = max(0, round(seconds * 1000))
    hours, milliseconds = divmod(milliseconds, 3_600_000)
    minutes, milliseconds = divmod(milliseconds, 60_000)
    whole_seconds, milliseconds = divmod(milliseconds, 1000)
    return f"{hours:02}:{minutes:02}:{whole_seconds:02},{milliseconds:03}"


def captions_srt(video: Video) -> str:
    cues: list[str] = []
    offset = 0.0
    for scene in video.scenes:
        end = offset + scene.duration_seconds
        text = scene.narration.replace("\r", " ").replace("\n", " ").strip()
        if text:
            cues.append(f"{len(cues) + 1}\n{srt_time(offset)} --> {srt_time(end)}\n{text}\n")
        offset = end
    return "\n".join(cues)


def create_export(video: Video, options: ExportOptions, media_root: Path) -> tuple[str, Path]:
    source = media_root / video.id / "video.mp4"
    if not source.is_file():
        raise FileNotFoundError("Rendered file not found")
    export_id = str(uuid.uuid4())
    folder = (media_root / video.id / "exports" / export_id).resolve()
    if not folder.is_relative_to(media_root.resolve()):
        raise ValueError("Invalid export location")
    folder.mkdir(parents=True)
    base = safe_name(options.filename or video.title)
    if options.shots and re.fullmatch(r"shot-\d+", base, re.IGNORECASE):
        base = f"{base}-video"
    output = folder / f"{base}.mp4"
    ffmpeg = shutil.which("ffmpeg")

    try:
        shots = [scene.duration_seconds for scene in video.scenes] if options.shots else []
        invoke("export", cwd=folder, timeout=1800 * (len(shots) + 2) + 30, job={
            "source": str(source.resolve()), "format": video.video_format,
            "ffmpeg": str(Path(ffmpeg).resolve()) if ffmpeg else None,
            "vertical": options.format == "vertical", "upscale": options.resolution == "4k",
            "audio": options.audio, "shots": shots,
        })
        if output != folder / "output.mp4":
            (folder / "output.mp4").replace(output)
        files = [output]
        if options.captions:
            captions = folder / f"{base}.srt"
            captions.write_text(captions_srt(video), encoding="utf-8")
            files.append(captions)
        if options.audio:
            audio = folder / f"{base}-narration.wav"
            (folder / "audio.wav").replace(audio)
            files.append(audio)
        files.extend(folder / f"shot-{index:03}.mp4" for index in range(1, len(shots) + 1))
        if len(files) == 1:
            return export_id, output
        bundle = folder / f"{base}.zip"
        with ZipFile(bundle, "w", compression=ZIP_DEFLATED) as archive:
            for file in files:
                archive.write(file, file.name)
        return export_id, bundle
    except Exception:
        shutil.rmtree(folder, ignore_errors=True)
        raise
