"""Local export bundles derived from the finished video and its scene timings."""

from __future__ import annotations

import re
import shutil
import uuid
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

from .media import _run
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
    output = folder / f"{base}.mp4"
    ffmpeg = shutil.which("ffmpeg")

    def transcode(*arguments: str) -> None:
        if not ffmpeg:
            raise RuntimeError("FFmpeg is required for this export option.")
        _run([ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", *arguments], lambda: False, timeout=1800)

    try:
        portrait = options.format == "vertical" or video.video_format == "short"
        if options.resolution == "4k":
            width, height = (2160, 3840) if portrait else (3840, 2160)
        else:
            width, height = (720, 1280) if portrait else (1280, 720)
        if options.resolution == "native" and (options.format == "original" or video.video_format == "short"):
            shutil.copyfile(source, output)
        else:
            transcode("-i", str(source), "-vf", f"scale={width}:{height}:force_original_aspect_ratio=decrease,pad={width}:{height}:(ow-iw)/2:(oh-ih)/2:color=0x18231c,setsar=1", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-movflags", "+faststart", str(output))
        files = [output]
        if options.captions:
            captions = folder / f"{base}.srt"
            captions.write_text(captions_srt(video), encoding="utf-8")
            files.append(captions)
        if options.audio:
            audio = folder / f"{base}-narration.wav"
            transcode("-i", str(source), "-vn", "-c:a", "pcm_s16le", str(audio))
            files.append(audio)
        if options.shots:
            offset = 0.0
            for index, scene in enumerate(video.scenes, 1):
                shot = folder / f"shot-{index:03}.mp4"
                transcode("-ss", str(offset), "-i", str(output), "-t", str(scene.duration_seconds), "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", str(shot))
                files.append(shot)
                offset += scene.duration_seconds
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
