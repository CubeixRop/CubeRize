"""Cross-language integration: the real native binary, encoder and probe."""

import json
import os
import shutil
import subprocess
import tempfile
import threading
import time
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app import engine, main, media
from app.agents import ProviderConfig, set_session_config


class EngineTests(unittest.TestCase):
    def test_missing_engine_cannot_silently_switch_renderers(self):
        with tempfile.TemporaryDirectory() as tmp:
            with patch.object(engine, "executable", return_value=Path(tmp) / "missing"):
                with self.assertRaisesRegex(RuntimeError, "engine is missing"):
                    engine.invoke("info")

    def test_model_timing_and_native_protocol(self):
        self.assertEqual(engine.info()["stages"], list(main.STAGES))
        payload = engine.invoke("storyboard", scenes=[
            {"narration": "A map unfolds.", "duration_seconds": 1},
            {"narration": "Two stamps.", "duration_seconds": "3"},
        ], seconds=8)
        self.assertEqual([scene["duration_seconds"] for scene in payload["scenes"]], [2, 6])
        with self.assertRaisesRegex(RuntimeError, "empty narration"):
            engine.invoke("storyboard", scenes=[{"narration": " "}], seconds=8)


@unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "Media tools required")
class NativeMediaTests(unittest.TestCase):
    def test_interrupted_encoding_keeps_previous_render_and_reaps_children(self):
        with tempfile.TemporaryDirectory(prefix="cuberize-cancel-") as tmp:
            target = Path(tmp)
            (target / "video.mp4").write_bytes(b"previous render")
            entered_encoder = threading.Event()

            def stop_during_encode():
                if any(target.glob(".render-*/segment-*.mkv")):
                    entered_encoder.set()
                return entered_encoder.is_set()

            with patch.dict(os.environ, {"CUBERIZE_DISABLE_TTS": "1"}):
                with self.assertRaises(engine.RenderCancelled):
                    media.render_video([{"narration": "A paper map.", "duration_seconds": 180}],
                                       target, "long", stop_during_encode)
            self.assertTrue(entered_encoder.is_set())
            self.assertEqual(list(target.iterdir()), [target / "video.mp4"])
            self.assertEqual((target / "video.mp4").read_bytes(), b"previous render")

    def test_python_provider_to_verified_video_and_rebuild(self):
        # Only model responses are fixtures. Persist and execute through the
        # actual API, native engine, FFmpeg, and independent FFprobe inspection.
        with tempfile.TemporaryDirectory(prefix="cuberize native ") as tmp:
            root = Path(tmp)
            with (
                patch.dict(os.environ, {
                    "CUBERIZE_DB_PATH": str(root / "db.sqlite"),
                    "CUBERIZE_DISABLE_TTS": "1",
                }),
                patch.object(main, "MEDIA_ROOT", root / "media"),
                patch("app.agents.ChatCompletionClient.complete", side_effect=[
                    "The first note. A second letter.",
                    json.dumps({"scenes": [
                        {"narration": "The first note.", "duration_seconds": 1},
                        {"narration": "A second letter.", "duration_seconds": 2},
                    ]}),
                    json.dumps({"visuals": ["A printed note", "A folded letter"]}),
                ]) as provider,
                TestClient(main.app) as client,
            ):
                self.addCleanup(set_session_config, None)
                set_session_config(ProviderConfig("http://127.0.0.1:11434/v1", "fixture", ""))
                health = client.get("/api/health").json()
                self.assertEqual(health["capabilities"]["engine"]["name"], "rust")
                skill = client.post("/api/skills", json={
                    "name": "Letters", "instructions": "Illustrate a physical letter.",
                }).json()
                style = client.post("/api/styles", json={
                    "name": "Letters", "skill_id": skill["id"], "visibility": "private",
                }).json()
                started = client.post("/api/runs", json={
                    "title": "Letters", "prompt": "A letter on a desk.", "style_id": style["id"],
                    "duration_seconds": 8, "review_mode": "hands_off", "video_format": "long",
                }).json()

                def finish():
                    deadline = time.monotonic() + 60
                    while time.monotonic() < deadline:
                        run = client.get(f"/api/runs/{started['id']}").json()
                        if run["state"] in {"complete", "failed"}:
                            self.assertEqual(run["state"], "complete", [s["error"] for s in run["stages"]])
                            return run["stages"]
                        time.sleep(0.1)
                    self.fail("Native workflow did not finish")

                stages = finish()
                self.assertEqual([s["result"]["mode"] for s in stages[:3]], ["model"] * 3)
                self.assertEqual(provider.call_count, 3)
                assembly = stages[4]["result"]
                self.assertEqual(assembly["engine"], "rust")
                self.assertTrue(assembly["verified"])
                self.assertEqual(assembly["voiced_scenes"], 0)
                self.assertEqual(assembly["scene_count"], 2)
                video = client.get("/api/videos").json()[0]
                self.assertEqual(video["status"], "ready")
                self.assertEqual(client.get(video["thumbnail_url"]).content[:4], b"\x89PNG")
                mp4 = root / "download.mp4"
                mp4.write_bytes(client.get(video["output_url"]).content)
                probe = json.loads(subprocess.check_output([
                    "ffprobe", "-v", "error", "-of", "json", "-show_streams", "-show_format", str(mp4),
                ], env=engine.tool_environment()))
                self.assertEqual({s["codec_name"] for s in probe["streams"]}, {"h264", "aac"})
                self.assertAlmostEqual(float(probe["format"]["duration"]), 8, delta=0.1)
                picture = next(s for s in probe["streams"] if s["codec_type"] == "video")
                self.assertEqual((picture["width"], picture["height"]), (1280, 720))
                self.assertEqual(int(picture["nb_frames"]), 192)

                # Rebuild starts after the two saved stages, with an edited
                # timeline. Don't call the fixture provider again.
                set_session_config(None)
                with patch.dict(os.environ, {"CUBERIZE_AI_MODEL": "", "CUBERIZE_AI_BASE_URL": ""}):
                    scenes = video["scenes"][:1]
                    scenes[0]["duration_seconds"] = 1
                    url = f"/api/videos/{video['id']}"
                    self.assertEqual(client.put(url + "/scenes", json={"scenes": scenes}).status_code, 200)
                    self.assertEqual(client.post(url + "/rebuild").status_code, 202)
                    updated = finish()
                    self.assertEqual(updated[4]["result"]["duration_seconds"], 1)
                    self.assertEqual(updated[4]["result"]["scene_count"], 1)
                    self.assertTrue(updated[5]["result"]["passed"])
                    self.assertEqual(provider.call_count, 3)
