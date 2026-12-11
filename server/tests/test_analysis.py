from __future__ import annotations

import json
import socket
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path
from fastapi import FastAPI
from fastapi.testclient import TestClient
from unittest.mock import patch

from app.analysis import (
    AnalysisAsset, AnalysisError, build_analysis, display_filename, fetch_public_video,
    inspect_video, sample_frames, validate_reference_set,
)
from app.agents import ProviderConfig


class AnalysisTests(unittest.TestCase):
    def asset(self, *, ident: str = "a", duration: float = 15) -> AnalysisAsset:
        return AnalysisAsset(
            id=ident, owner_id="local-user", filename=f"{ident}.mp4", size_bytes=1024,
            duration_seconds=duration, width=1920, height=1080, fps=30, has_audio=True,
        )

    def test_inspection_uses_probe_facts_and_strips_path_from_filename(self) -> None:
        info = {
            "format": {"duration": "12.5", "format_name": "mov,mp4,m4a"},
            "streams": [
                {"codec_type": "video", "width": 1920, "height": 1080, "avg_frame_rate": "30000/1001", "disposition": {"attached_pic": 0}},
                {"codec_type": "audio"},
            ],
        }
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "source.bin"
            path.write_bytes(b"x" * 20)
            with patch("app.analysis._tool", return_value=json.dumps(info).encode()):
                asset = inspect_video(path, "asset", "owner", "C:\\private\\key.mp4\n")
        self.assertEqual(asset.filename, "key.mp4")
        self.assertEqual(asset.duration_seconds, 12.5)
        self.assertEqual(asset.width, 1920)
        self.assertAlmostEqual(asset.fps, 29.97, places=2)
        self.assertTrue(asset.has_audio)

    def test_inspection_rejects_duration_over_30_minutes(self) -> None:
        info = {"format": {"duration": "1801", "format_name": "mp4"}, "streams": [{"codec_type": "video", "width": 10, "height": 10}]}
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "x"
            path.write_bytes(b"x")
            with patch("app.analysis._tool", return_value=json.dumps(info).encode()):
                with self.assertRaisesRegex(AnalysisError, "30 minutes"):
                    inspect_video(path, "asset", "owner", "x.mp4")

    def test_frame_samples_have_three_bounded_timestamps(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            source = Path(temp) / "source.mp4"
            source.write_bytes(b"video")
            asset = self.asset(duration=20)
            def create_frame(args, **kwargs):
                Path(args[-1]).write_bytes(b"frame")
                return b""
            with patch("app.analysis._tool", side_effect=create_frame) as tool:
                frames = sample_frames(source, asset, Path(temp) / "frames")
            self.assertEqual(len(frames), 3)
            self.assertEqual([row[0] for row in frames], [0, 9, 18])
            self.assertEqual(tool.call_count, 3)

    def test_offline_mode_labels_metadata_and_does_not_invent_visual_observations(self) -> None:
        with tempfile.TemporaryDirectory() as temp, patch("app.analysis.active_config", return_value=ProviderConfig("", "", "")):
            result = build_analysis("analysis", "local-user", [self.asset()], Path(temp), "colors")
        self.assertEqual(result.mode, "metadata")
        self.assertIsNone(result.model)
        self.assertIn("No visual style", result.blueprint)
        self.assertIn("Metadata inspection", result.warning)

    def test_visual_model_receives_sampled_images_and_returns_grounded_blueprint(self) -> None:
        config = ProviderConfig("https://provider.example/v1", "vision-model", "secret", 2)
        response = json.dumps({"summary": "A fixed view of a printed page.", "observations": ["Paper fills most of the frame."], "blueprint": "Keep the page visible while highlighting details."})
        with tempfile.TemporaryDirectory() as temp:
            frame = Path(temp) / "frame.jpg"
            frame.write_bytes(b"\xff\xd8jpeg\xff\xd9")
            with patch("app.analysis.active_config", return_value=config), patch("app.analysis.sample_frames", return_value=[(0, frame)]), patch("app.analysis.ChatCompletionClient.complete", return_value=response) as completion:
                result = build_analysis("analysis", "local-user", [self.asset()], Path(temp), "composition")
        self.assertEqual(result.mode, "sampled_frames")
        self.assertEqual(result.model, "vision-model")
        self.assertIn("sampled frames", result.warning)
        self.assertTrue(any(item.get("type") == "image_url" for item in completion.call_args.args[1]))
        self.assertNotIn("secret", json.dumps(result.model_dump()))

    def test_non_vision_provider_falls_back_to_truthful_metadata(self) -> None:
        config = ProviderConfig("https://provider.example/v1", "text-model", "secret", 2)
        with tempfile.TemporaryDirectory() as temp, patch("app.analysis.active_config", return_value=config), patch("app.analysis.sample_frames", side_effect=AnalysisError("frame failure")), patch("app.analysis.ChatCompletionClient.complete") as completion:
            result = build_analysis("analysis", "local-user", [self.asset()], Path(temp), "")
        self.assertEqual(result.mode, "metadata")
        self.assertIn("could not analyze sampled images", result.warning)
        completion.assert_not_called()

    def test_file_count_and_combined_duration_are_capped(self) -> None:
        with self.assertRaisesRegex(AnalysisError, "one and five"):
            validate_reference_set([])
        with self.assertRaisesRegex(AnalysisError, "five"):
            validate_reference_set([self.asset(ident=str(i)) for i in range(6)])
        with self.assertRaisesRegex(AnalysisError, "30 minutes"):
            validate_reference_set([self.asset(ident="a", duration=1000), self.asset(ident="b", duration=801)])

    def test_url_ingest_rejects_youtube_pages_private_addresses_and_hidden_paths(self) -> None:
        with self.assertRaisesRegex(AnalysisError, "YouTube"):
            fetch_public_video("https://www.youtube.com/watch?v=hidden", Path("unused"))
        with patch("app.analysis.socket.getaddrinfo", return_value=[(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443))]):
            with self.assertRaisesRegex(AnalysisError, "public") as blocked:
                fetch_public_video("https://example.com/secret.mp4?key=private", Path("unused"))
        self.assertNotIn("private", str(blocked.exception))
        self.assertEqual(display_filename("../../movie.mp4"), "movie.mp4")

    def test_reference_urls_require_direct_https(self) -> None:
        with self.assertRaisesRegex(AnalysisError, "public HTTPS"):
            fetch_public_video("http://example.com/movie.mp4", Path("unused"))

    def test_router_persists_upload_analysis_and_enforces_local_ownership(self) -> None:
        from app.analysis_api import create_analysis_router

        with tempfile.TemporaryDirectory() as temp:
            records: dict[tuple[str, str], object] = {}
            def save(kind, value): records[(kind, value.id)] = value
            def get(kind, ident, schema): return records.get((kind, ident))
            def all_records(kind, schema): return [value for (record_kind, _), value in records.items() if record_kind == kind]
            app = FastAPI()
            app.include_router(create_analysis_router(Path(temp), save, get, all_records, lambda actor: actor or "local-user"))
            with TestClient(app) as client:
                def inspect(path, asset_id, owner, filename):
                    return self.asset(ident=asset_id).model_copy(update={"owner_id": owner, "filename": display_filename(filename), "size_bytes": path.stat().st_size})
                def sample(path, asset, output):
                    output.mkdir(parents=True, exist_ok=True)
                    for index in range(3):
                        (output / f"frame-{index}.jpg").write_bytes(b"sample")
                    return [(0.0, output / "frame-0.jpg")]
                with patch("app.analysis_api.inspect_video", side_effect=inspect), patch("app.analysis_api.sample_frames", side_effect=sample):
                    uploaded = client.post("/api/analysis/assets", content=b"video", headers={"Content-Type": "application/octet-stream", "X-Filename": "../reference.mp4"})
                    self.assertEqual(uploaded.status_code, 201, uploaded.text)
                    asset_id = uploaded.json()["id"]
                    self.assertEqual(uploaded.json()["filename"], "reference.mp4")
                    self.assertEqual(client.get(f"/api/analysis/assets/{asset_id}/frames/2").status_code, 200)
                    self.assertEqual(client.get(f"/api/analysis/assets/{asset_id}/thumbnail", headers={"X-Actor-Id": "someone-else"}).status_code, 404)
                    analyzed = client.post("/api/analyses", json={"asset_ids": [asset_id], "urls": [], "focus": "colors"})
                    self.assertEqual(analyzed.status_code, 201, analyzed.text)
                    body = analyzed.json()
                    self.assertEqual(body["mode"], "metadata")
                    self.assertIn("No visual style", body["blueprint"])
                    self.assertEqual(client.get(f"/api/analyses/{body['id']}").status_code, 200)

    def test_router_rejects_oversized_upload_before_reading_body(self) -> None:
        from app.analysis_api import create_analysis_router, MAX_FILE_BYTES
        with tempfile.TemporaryDirectory() as temp:
            app = FastAPI()
            app.include_router(create_analysis_router(Path(temp), lambda *args: None, lambda *args: None, lambda *args: [], lambda actor: actor or "local-user"))
            with TestClient(app) as client:
                response = client.post("/api/analysis/assets", content=b"", headers={"Content-Length": str(MAX_FILE_BYTES + 1)})
            self.assertEqual(response.status_code, 413)

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg tools are not installed")
    def test_real_short_video_inspects_and_samples_frames(self) -> None:
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            video = root / "object-first.mp4"
            subprocess.run([
                "ffmpeg", "-v", "error", "-f", "lavfi", "-i", "color=c=tan:s=640x360:d=2:r=12",
                "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-shortest", "-t", "2", "-c:v", "libx264",
                "-pix_fmt", "yuv420p", "-c:a", "aac", str(video),
            ], check=True, timeout=30, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            asset = inspect_video(video, "sample", "local-user", video.name)
            self.assertEqual(asset.width, 640)
            self.assertTrue(asset.has_audio)
            frames = sample_frames(video, asset, root / "frames")
            self.assertEqual(len(frames), 3)
            self.assertTrue(all(frame.is_file() and frame.stat().st_size > 100 for _, frame in frames))


if __name__ == "__main__":
    unittest.main()
