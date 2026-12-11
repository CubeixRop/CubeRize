"""Verify export captions, file boundaries, and FFmpeg bundle output."""

import json
import shutil
import subprocess
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from zipfile import ZipFile

from app.exports import captions_srt, create_export, safe_name
from app.schemas import ExportOptions, Scene, Video


def fixture_video() -> Video:
    return Video(
        id="export-test", owner_id="local-user", title="A paper map", status="ready",
        run_id="run-test", video_format="long", style_id="style-test",
        style_name_snapshot="Illustrated", skill_id_snapshot="skill-test",
        skill_instructions_snapshot="Draw a map", skill_version_snapshot=1,
        prompt="Paper map opens", created_at=datetime.now(timezone.utc), duration_seconds=1,
        scenes=[Scene(id="scene-1", narration="The map opens.", visual="Map", duration_seconds=0.5),
                Scene(id="scene-2", narration="A cube follows.", visual="Cube", duration_seconds=0.5)],
    )


class ExportTests(unittest.TestCase):
    def test_captions_follow_timed_scene_boundaries_and_filename_is_safe(self):
        captions = captions_srt(fixture_video())
        self.assertIn("00:00:00,000 --> 00:00:00,500", captions)
        self.assertIn("00:00:00,500 --> 00:00:01,000", captions)
        self.assertIn("A cube follows.", captions)
        for name in ("../../escaped", "CON", "A:name?", ""):
            self.assertNotIn("/", safe_name(name))
            self.assertNotIn(":", safe_name(name))
        self.assertEqual(safe_name("CON"), "CubeRize-video")

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg tools required")
    def test_real_vertical_export_bundle_contains_video_captions_audio_and_shots(self):
        with tempfile.TemporaryDirectory(prefix="cuberize-export-test-") as temporary:
            root = Path(temporary)
            video = fixture_video()
            folder = root / video.id
            folder.mkdir()
            subprocess.run([
                shutil.which("ffmpeg"), "-hide_banner", "-loglevel", "error", "-y",
                "-f", "lavfi", "-i", "color=c=green:s=160x90:r=10:d=1",
                "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", "1",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", str(folder / "video.mp4"),
            ], check=True, capture_output=True)
            export_id, bundle = create_export(video, ExportOptions(filename="../result", format="vertical", captions=True, audio=True, shots=True), root)
            self.assertTrue(bundle.is_relative_to(root))
            self.assertEqual(bundle.parent.name, export_id)
            with ZipFile(bundle) as archive:
                names = archive.namelist()
                self.assertTrue(any(name.endswith(".srt") for name in names))
                self.assertTrue(any(name.endswith(".wav") for name in names))
                self.assertIn("shot-001.mp4", names)
                self.assertIn("shot-002.mp4", names)
                video_name = next(name for name in names if name.endswith(".mp4") and not name.startswith("shot-"))
                archive.extract(video_name, root / "check")
            probe = subprocess.run([
                shutil.which("ffprobe"), "-v", "error", "-show_streams", "-of", "json", str(root / "check" / video_name),
            ], check=True, capture_output=True, text=True)
            streams = json.loads(probe.stdout)["streams"]
            picture = next(stream for stream in streams if stream["codec_type"] == "video")
            self.assertEqual((picture["width"], picture["height"]), (720, 1280))
            self.assertTrue(any(stream["codec_type"] == "audio" for stream in streams))


if __name__ == "__main__":
    unittest.main()
