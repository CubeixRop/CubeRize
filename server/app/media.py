"""Local storyboard-video rendering with optional operating-system narration.

This renderer creates illustrated document/desk scenes; it does not claim to
reproduce an undefined named style. User text is data, never shell code.
"""

from __future__ import annotations

import hashlib
import json
import math
import os
import shutil
import subprocess
import tempfile
import textwrap
import time
import wave
from functools import lru_cache
from pathlib import Path
from typing import Callable

from PIL import Image, ImageDraw, ImageFilter, ImageFont


class RenderCancelled(RuntimeError):
    """Raised when a render was stopped before publishing a finished output."""


def _check_cancelled(cancelled: Callable[[], bool]) -> None:
    if cancelled():
        raise RenderCancelled("Rendering stopped")


def _run(
    args: list[str], cancelled: Callable[[], bool], timeout: float = 120,
    cwd: Path | None = None,
) -> None:
    """Drain stderr to disk so lengthy encodes cannot deadlock on a full pipe."""
    _check_cancelled(cancelled)
    flags = subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0
    with tempfile.TemporaryFile() as errors:
        process = subprocess.Popen(
            args, cwd=cwd, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL,
            stderr=errors, creationflags=flags,
        )
        start = time.monotonic()
        try:
            while process.poll() is None:
                _check_cancelled(cancelled)
                if time.monotonic() - start > timeout:
                    raise TimeoutError("The local media tool exceeded its time limit")
                try:
                    process.wait(timeout=0.1)
                except subprocess.TimeoutExpired:
                    pass
            _check_cancelled(cancelled)
            if process.returncode:
                errors.seek(0, os.SEEK_END)
                errors.seek(max(0, errors.tell() - 2400))
                detail = errors.read().decode("utf-8", errors="replace").strip()
                raise RuntimeError(f"Local media tool failed ({process.returncode}): {detail}")
        finally:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=5)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait(timeout=5)


@lru_cache(maxsize=1)
def capabilities() -> dict:
    windows_tts = os.name == "nt" and bool(shutil.which("powershell.exe"))
    espeak = bool(shutil.which("espeak-ng") or shutil.which("espeak"))
    return {
        "ffmpeg": bool(shutil.which("ffmpeg")),
        "ffprobe": bool(shutil.which("ffprobe")),
        "tts": windows_tts or espeak,
        "tts_engine": "windows-system-speech" if windows_tts else "espeak" if espeak else None,
        "renderer": "local-illustrated-storyboard",
    }


@lru_cache(maxsize=32)
def _font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        Path(os.environ.get("WINDIR", "C:/Windows")) / "Fonts" / ("segoeuib.ttf" if bold else "segoeui.ttf"),
        Path("/usr/share/fonts/truetype/dejavu") / ("DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"),
        Path("/System/Library/Fonts/Supplemental/Arial Bold.ttf" if bold else "/System/Library/Fonts/Supplemental/Arial.ttf"),
    ]
    for candidate in candidates:
        if candidate.is_file():
            return ImageFont.truetype(str(candidate), size)
    return ImageFont.load_default(size=size)


def _lines(text: str, width: int, font: ImageFont.ImageFont, draw: ImageDraw.ImageDraw, max_lines: int) -> list[str]:
    words = " ".join(text.split()).split()
    lines: list[str] = []
    line = ""
    for word in words:
        # Individual unbroken strings must not draw outside their physical object.
        while word and draw.textlength(word, font=font) > width:
            word = word[:-1]
        trial = f"{line} {word}".strip()
        if line and draw.textlength(trial, font=font) > width:
            lines.append(line)
            line = word
        else:
            line = trial
        if len(lines) >= max_lines:
            break
    if line and len(lines) < max_lines:
        lines.append(line)
    return lines


def _shadow(image: Image.Image, box: tuple[int, int, int, int], radius: int = 18) -> None:
    layer = Image.new("RGBA", image.size)
    draw = ImageDraw.Draw(layer)
    shifted = (box[0] + 9, box[1] + 15, box[2] + 12, box[3] + 22)
    draw.rounded_rectangle(shifted, radius=radius, fill=(7, 24, 30, 85))
    image.alpha_composite(layer.filter(ImageFilter.GaussianBlur(15)))


def _cube(draw: ImageDraw.ImageDraw, cx: int, cy: int, size: int, accent: tuple[int, int, int]) -> None:
    h = int(size * 0.52)
    top = [(cx, cy - h), (cx + size, cy), (cx, cy + h), (cx - size, cy)]
    left = [(cx - size, cy), (cx, cy + h), (cx, cy + h + size), (cx - size, cy + size)]
    right = [(cx, cy + h), (cx + size, cy), (cx + size, cy + size), (cx, cy + h + size)]
    draw.polygon(top, fill=tuple(min(255, c + 32) for c in accent))
    draw.polygon(left, fill=accent)
    draw.polygon(right, fill=tuple(max(0, c - 35) for c in accent))
    for polygon in (top, left, right):
        draw.line(polygon + [polygon[0]], fill=(247, 235, 201, 90), width=2)


def _scene_image(scene: dict, index: int, size: tuple[int, int], path: Path) -> None:
    """Draw a concrete object before adding short annotations on its surface."""
    width, height = size
    portrait = height > width
    digest = hashlib.sha256(str(scene.get("visual", "") or scene.get("narration", "")).encode()).digest()
    accent = [(219, 118, 71), (63, 143, 131), (98, 129, 194), (174, 124, 172)][digest[0] % 4]
    image = Image.new("RGBA", size)
    draw = ImageDraw.Draw(image)
    # A subtly lit desk with grain and a physical edge, never an empty black field.
    for y in range(height):
        t = y / height
        draw.line((0, y, width, y), fill=(int(213 - 34*t), int(199 - 36*t), int(174 - 29*t), 255))
    for y in range(18, height, 37):
        draw.line((0, y, width, y + 8), fill=(170, 148, 120, 32), width=2)
    draw.polygon([(int(width*.72), 0), (width, 0), (width, height), (int(width*.92), height)], fill=(227, 216, 191, 170))
    margin = int(width * (0.10 if portrait else 0.08))
    paper = (margin, int(height * (0.16 if portrait else 0.10)), int(width*(0.85 if portrait else 0.57)), int(height*(0.70 if portrait else 0.87)))
    _shadow(image, paper)
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle(paper, radius=8, fill=(249, 245, 228), outline=(233, 224, 197), width=2)
    # Printed border, binder clip, and a folded corner establish a real document.
    draw.rectangle((paper[0]+25, paper[1]+25, paper[2]-25, paper[3]-25), outline=(218, 212, 188), width=2)
    draw.rounded_rectangle((paper[0]+42, paper[1]-17, paper[0]+111, paper[1]+22), radius=8, fill=(57, 73, 74))
    draw.arc((paper[0]+54, paper[1]-36, paper[0]+100, paper[1]+4), 180, 360, fill=(110, 125, 122), width=5)
    tx = paper[0] + 48
    text_width = paper[2] - tx - 44
    label_font = _font(16 if portrait else 17, True)
    draw.text((tx, paper[1]+55), f"FIELD NOTES / {index + 1:02d}", font=label_font, fill=accent)
    heading = str(scene.get("visual") or scene.get("narration") or "Scene")
    heading = " ".join(heading.split()[:12])
    heading_font = _font(33 if portrait else 31, True)
    lines = _lines(heading, text_width, heading_font, draw, 3)
    y = paper[1] + 103
    for line in lines:
        draw.text((tx, y), line, font=heading_font, fill=(39, 63, 65))
        y += 43
    y += 25
    draw.line((tx, y, paper[2]-46, y), fill=accent, width=4)
    # Short narration excerpts are printed on the document; the object remains dominant.
    caption_font = _font(22 if portrait else 20)
    caption = " ".join(str(scene.get("narration", "")).split()[:30])
    for line in _lines(caption, text_width, caption_font, draw, 4):
        y += 34
        draw.text((tx, y), line, font=caption_font, fill=(76, 86, 80))
    for line_index in range(3):
        line_y = paper[3] - 94 + line_index * 15
        if line_y > y + 35:
            draw.line((tx, line_y, paper[2] - 45 - line_index*28, line_y), fill=(214, 211, 190), width=3)

    if portrait:
        cx, cy, cube_size = int(width*.68), int(height*.79), 86
        draw.ellipse((cx-116, cy+54, cx+118, cy+139), fill=(91, 88, 68, 60))
        _cube(draw, cx, cy, cube_size, accent)
        # A pencil next to the paper adds a second recognisable object.
        draw.line((width*.17, height*.76, width*.24, height*.91), fill=(192, 110, 55), width=16)
        draw.polygon([(int(width*.24)-8, int(height*.91)-4), (int(width*.24)+7, int(height*.91)+1), (int(width*.25), int(height*.94))], fill=(56, 66, 66))
    else:
        cx, cy, cube_size = int(width*.78), int(height*.44), 103
        draw.ellipse((cx-145, cy+78, cx+145, cy+184), fill=(91, 88, 68, 55))
        _cube(draw, cx, cy, cube_size, accent)
        # A notebook with a small chart gives landscape compositions visible depth.
        note = (int(width*.66), int(height*.77), int(width*.92), int(height*.94))
        draw.rounded_rectangle(note, radius=8, fill=(242, 225, 173), outline=(207, 188, 141), width=2)
        for i in range(5):
            x = note[0] + 27 + i*47
            bar_height = 20 + ((digest[i + 1] % 50))
            draw.rounded_rectangle((x, note[3]-20-bar_height, x+24, note[3]-20), radius=3, fill=accent)
    image.convert("RGB").save(path)


def _narrate(text: str, target: Path, cancelled: Callable[[], bool]) -> bool:
    if not text.strip() or os.environ.get("CUBERIZE_DISABLE_TTS") == "1":
        return False
    try:
        if os.name == "nt" and shutil.which("powershell.exe"):
            source = target.with_suffix(".txt")
            source.write_text(text, encoding="utf-8")
            _run([
                shutil.which("powershell.exe") or "powershell.exe", "-NoProfile", "-NonInteractive",
                "-ExecutionPolicy", "Bypass", "-File", str(Path(__file__).with_name("narrate.ps1")),
                "-InputPath", str(source), "-OutputPath", str(target),
            ], cancelled, timeout=120)
        elif engine := shutil.which("espeak-ng") or shutil.which("espeak"):
            source = target.with_suffix(".txt")
            source.write_text(text, encoding="utf-8")
            _run([engine, "-f", str(source), "-w", str(target)], cancelled, timeout=120)
        else:
            return False
        with wave.open(str(target), "rb") as audio:
            return audio.getnframes() > 0
    except RenderCancelled:
        raise
    except (OSError, RuntimeError, TimeoutError, wave.Error):
        # Narration is optional. The returned audio_mode makes fallback explicit.
        target.unlink(missing_ok=True)
        return False


def _atempo(rate: float) -> str:
    filters: list[str] = []
    while rate > 2:
        filters.append("atempo=2")
        rate /= 2
    if rate > 1.001:
        filters.append(f"atempo={rate:.6f}")
    return ",".join(filters)


def render_video(
    scenes: list[dict], output_dir: Path, video_format: str,
    cancelled: Callable[[], bool],
) -> dict:
    """Render a sequence to H.264/AAC MP4 and publish outputs atomically.

    Short uses 720x1280 and long uses 1280x720. Each scene lasts its requested
    duration (within one video frame); narration is padded or tempo-fitted.
    Failed/cancelled renders leave no partial output or temporary assets.
    """
    _check_cancelled(cancelled)
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required for local video rendering. Install it and restart CubeRize.")
    if video_format not in {"short", "long"}:
        raise ValueError("video_format must be 'short' or 'long'")
    if not scenes or len(scenes) > 300:
        raise ValueError("A video must contain between 1 and 300 scenes")
    prepared: list[dict] = []
    for index, scene in enumerate(scenes):
        duration = float(scene.get("duration_seconds", 5))
        if not math.isfinite(duration) or duration < .25 or duration > 1800:
            raise ValueError(f"Scene {index + 1} duration must be between 0.25 and 1800 seconds")
        prepared.append({
            "id": str(scene.get("id", index + 1)),
            "narration": str(scene.get("narration", ""))[:40000],
            "visual": str(scene.get("visual", ""))[:4000],
            "duration_seconds": duration,
        })
    if sum(scene["duration_seconds"] for scene in prepared) > 3600:
        raise ValueError("A local render may not exceed one hour")
    size = (720, 1280) if video_format == "short" else (1280, 720)
    width, height = size
    output_dir = Path(output_dir).resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    voiced = 0
    with tempfile.TemporaryDirectory(prefix=".render-", dir=output_dir) as work:
        workspace = Path(work)
        segments: list[str] = []
        for index, scene in enumerate(prepared):
            _check_cancelled(cancelled)
            frame = workspace / f"scene-{index:04d}.png"
            speech = workspace / f"speech-{index:04d}.wav"
            segment = workspace / f"segment-{index:04d}.mp4"
            duration = scene["duration_seconds"]
            _scene_image(scene, index, size, frame)
            narration_available = _narrate(scene["narration"], speech, cancelled)
            voiced += int(narration_available)
            args = [ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-loop", "1", "-framerate", "24", "-i", str(frame)]
            audio_filter = "apad"
            if narration_available:
                args += ["-i", str(speech)]
                with wave.open(str(speech), "rb") as audio:
                    speech_duration = audio.getnframes() / audio.getframerate()
                tempo = _atempo(speech_duration / duration)
                audio_filter = f"{tempo},apad" if tempo else "apad"
            else:
                args += ["-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100"]
            # A small slow push-in gives illustrated objects restrained camera motion.
            vf = f"zoompan=z='min(pzoom+0.00012,1.04)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={width}x{height}:fps=24,format=yuv420p"
            args += [
                "-map", "0:v:0", "-map", "1:a:0", "-vf", vf,
                "-af", audio_filter, "-t", f"{duration:.6f}", "-c:v", "libx264",
                "-preset", "veryfast", "-crf", "23", "-threads", "2", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-ar", "44100", "-ac", "2", "-b:a", "128k",
                "-movflags", "+faststart", str(segment),
            ]
            _run(args, cancelled, timeout=max(120, duration*4))
            segments.append(segment.name)
        _check_cancelled(cancelled)
        (workspace / "concat.txt").write_text("".join(f"file '{name}'\n" for name in segments), encoding="utf-8")
        staged = workspace / "video.mp4"
        _run([
            ffmpeg, "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-f", "concat",
            "-safe", "1", "-i", "concat.txt", "-c", "copy", "-movflags", "+faststart", str(staged),
        ], cancelled, timeout=180, cwd=workspace)
        _check_cancelled(cancelled)
        thumbnail = workspace / "thumbnail.png"
        shutil.copyfile(workspace / "scene-0000.png", thumbnail)
        metadata = {
            "output_path": str(output_dir / "video.mp4"),
            "thumbnail_path": str(output_dir / "thumbnail.png"),
            "duration_seconds": sum(scene["duration_seconds"] for scene in prepared),
            "audio_mode": "narration" if voiced == len(prepared) else "silent",
            "voiced_scenes": voiced,
            "scene_count": len(prepared),
            "width": width, "height": height,
        }
        # The caller can present a warning if narration was only partly available.
        metadata["audio_warning"] = None if voiced == len(prepared) else "System narration was unavailable for one or more scenes; those scenes contain silence."
        os.replace(staged, output_dir / "video.mp4")
        os.replace(thumbnail, output_dir / "thumbnail.png")
        (output_dir / "render.json").write_text(json.dumps(metadata, indent=2), encoding="utf-8")
    return metadata
