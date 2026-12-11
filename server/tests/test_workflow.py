"""Integration tests for persisted styles, workflow checkpoints, and outputs."""

from __future__ import annotations

import os
import tempfile
import threading
import time
import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

_TEST_ROOT = Path(tempfile.mkdtemp(prefix="cuberize-tests-"))
os.environ["CUBERIZE_DB_PATH"] = str(_TEST_ROOT / "cuberize-test.db")

from fastapi.testclient import TestClient  # noqa: E402

from app import main  # noqa: E402
from app import media  # noqa: E402
from app.routine_scheduler import DueRoutine  # noqa: E402


def _fake_render(scenes: list[dict], output_dir: Path, video_format: str, cancelled) -> dict:
    if cancelled():
        raise RuntimeError("cancelled")
    output_dir.mkdir(parents=True, exist_ok=True)
    output = output_dir / "video.mp4"
    output.write_bytes(b"0" * 2048)
    thumbnail = output_dir / "thumbnail.png"
    thumbnail.write_bytes(b"png")
    return {
        "output_path": str(output),
        "thumbnail_path": str(thumbnail),
        "duration_seconds": sum(scene["duration_seconds"] for scene in scenes),
        "width": 720 if video_format == "short" else 1280,
        "height": 1280 if video_format == "short" else 720,
        "audio_mode": "silent",
    }


class CubeRizeWorkflowTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        main.MEDIA_ROOT = _TEST_ROOT / "media"
        cls.render_patch = patch.object(media, "render_video", side_effect=_fake_render)
        cls.cap_patch = patch.object(media, "capabilities", return_value={"ffmpeg": True, "tts": False})
        cls.render_patch.start()
        cls.cap_patch.start()
        cls.client = TestClient(main.app)
        cls.client.__enter__()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.client.__exit__(None, None, None)
        cls.render_patch.stop()
        cls.cap_patch.stop()

    def setUp(self) -> None:
        self.ai_env = patch.dict(os.environ, {
            "CUBERIZE_AI_BASE_URL": "",
            "CUBERIZE_AI_MODEL": "",
            "CUBERIZE_AI_API_KEY": "",
        }, clear=False)
        self.ai_env.start()
        with main._connect() as conn:
            conn.execute("DELETE FROM records")
        main._initialize()

    def tearDown(self) -> None:
        self.ai_env.stop()

    @staticmethod
    def wait_run(run_id: str, state: str, timeout: float = 4.0) -> dict:
        deadline = time.monotonic() + timeout
        while time.monotonic() < deadline:
            response = CubeRizeWorkflowTests.client.get(f"/api/runs/{run_id}")
            if response.status_code == 200 and response.json()["state"] == state:
                return response.json()
            time.sleep(0.015)
        raise AssertionError(f"Run {run_id} did not reach {state}")

    def seed_refs(self) -> tuple[dict, dict]:
        boot = self.client.get("/api/bootstrap").json()
        style = next(item for item in boot["styles"] if item["name"] == "Illustrated storyboard")
        skill = next(item for item in boot["skills"] if item["id"] == style["skill_id"])
        return style, skill

    def new_run(self, review: str = "key_stages") -> dict:
        style, _ = self.seed_refs()
        response = self.client.post("/api/runs", json={
            "title": "A paper map",
            "prompt": "A paper map opens. A small cube rolls across a desk.",
            "style_id": style["id"],
            "video_format": "short",
            "review_mode": review,
            "duration_seconds": 8,
        })
        self.assertEqual(response.status_code, 202, response.text)
        return response.json()

    def test_named_styles_require_definitions_but_default_is_ready(self) -> None:
        styles = self.client.get("/api/styles").json()
        self.assertTrue(next(x for x in styles if x["name"] == "Zach D Films")["needs_definition"])
        self.assertTrue(next(x for x in styles if x["name"] == "Rick Clips")["needs_definition"])
        unavailable = next(x for x in styles if x["name"] == "Rick Clips")
        response = self.client.post("/api/runs", json={
            "title": "Undefined style", "prompt": "An object appears.",
            "style_id": unavailable["id"], "video_format": "short",
        })
        self.assertEqual(response.status_code, 422)

    def test_public_style_shares_skill_but_creator_owns_replacement(self) -> None:
        owner = {"X-Actor-Id": "owner"}
        viewer = {"X-Actor-Id": "viewer"}
        skill = self.client.post("/api/skills", headers=owner, json={
            "name": "My skill", "instructions": "Show a paper model.",
        }).json()
        style = self.client.post("/api/styles", headers=owner, json={
            "name": "Public model", "skill_id": skill["id"], "visibility": "everyone",
        }).json()
        self.assertEqual(self.client.get("/api/skills", headers=viewer).json()[0]["id"], skill["id"])
        self.assertIn(style["id"], {item["id"] for item in self.client.get("/api/styles", headers=viewer).json()})
        private = self.client.post("/api/skills", headers=viewer, json={
            "name": "Viewer skill", "instructions": "Do not take ownership.",
        }).json()
        denied = self.client.put(f"/api/styles/{style['id']}/skill", headers=viewer, json={"skill_id": private["id"]})
        self.assertEqual(denied.status_code, 403)
        fav = self.client.patch(f"/api/styles/{style['id']}", headers=viewer, json={"favorite": True})
        self.assertTrue(fav.json()["favorite"])
        hidden = self.client.patch(f"/api/styles/{style['id']}", headers=viewer, json={"visibility": "private"})
        self.assertEqual(hidden.status_code, 403)

    def test_key_checkpoints_and_video_skill_snapshot(self) -> None:
        run = self.new_run("key_stages")
        first = self.wait_run(run["id"], "waiting_review")
        self.assertEqual(first["stages"][0]["id"], "script")
        self.assertEqual(first["stages"][0]["state"], "complete")
        self.assertEqual(first["stages"][0]["result"]["mode"], "offline")
        self.client.post(f"/api/runs/{run['id']}/approve")
        second = self.wait_run(run["id"], "waiting_review")
        self.assertEqual(second["stages"][-1]["id"], "qa")
        self.client.post(f"/api/runs/{run['id']}/approve")
        finished = self.wait_run(run["id"], "complete")
        self.assertEqual(len(finished["stages"]), 6)
        video = self.client.get("/api/videos").json()[0]
        self.assertEqual(video["status"], "ready")
        self.assertEqual(video["skill_id_snapshot"], run["skill_id_snapshot"])
        self.assertEqual(video["scenes"][0]["narration"], "A paper map opens.")
        self.assertEqual(self.client.get(video["output_url"]).status_code, 200)
        self.assertEqual(self.client.get(video["thumbnail_url"]).status_code, 200)

    def test_completed_run_is_published_after_video_is_ready(self) -> None:
        workflow = main._workflow
        self.assertIsNotNone(workflow)
        ready_to_finalize = threading.Event()
        allow_finalize = threading.Event()
        original_finish = workflow._finish_video

        def delay_finalize(run_id: str, status: str) -> None:
            if status == "ready":
                ready_to_finalize.set()
                if not allow_finalize.wait(4):
                    raise TimeoutError("Final video status was not released")
            original_finish(run_id, status)

        with patch.object(workflow, "_finish_video", side_effect=delay_finalize):
            run = self.new_run("hands_off")
            try:
                self.assertTrue(ready_to_finalize.wait(2))
                pending = self.client.get(f"/api/runs/{run['id']}").json()
                video = self.client.get("/api/videos").json()[0]
                self.assertNotEqual(pending["state"], "complete")
                self.assertEqual(video["status"], "building")
            finally:
                allow_finalize.set()

            finished = self.wait_run(run["id"], "complete")
            video = self.client.get("/api/videos").json()[0]
            self.assertEqual(finished["state"], "complete")
            self.assertEqual(video["status"], "ready")
            self.assertIsNotNone(video["output_url"])

    def test_every_stage_review_stop_and_approval(self) -> None:
        run = self.new_run("each_stage")
        expected = ["script", "storyboard", "visuals", "audio", "assembly", "qa"]
        for index, stage_name in enumerate(expected):
            paused = self.wait_run(run["id"], "waiting_review")
            self.assertEqual(paused["stages"][index]["id"], stage_name)
            if stage_name == "visuals":
                stopped = self.client.post(f"/api/runs/{run['id']}/stop").json()
                self.assertEqual(stopped["state"], "stopped")
                self.assertEqual(self.client.get("/api/videos").json()[0]["status"], "stopped")
                self.assertEqual(self.client.post(f"/api/runs/{run['id']}/approve").status_code, 409)
                break
            self.client.post(f"/api/runs/{run['id']}/approve")

    def test_routine_uses_replacement_skill_but_prior_video_does_not_change(self) -> None:
        style, old_skill = self.seed_refs()
        actor = {"X-Actor-Id": "local-user"}
        routine = self.client.post("/api/routines", headers=actor, json={
            "name": "Future stories", "style_id": style["id"], "video_format": "short",
            "prompt": "The cube rests on a printed page.", "review_mode": "hands_off",
        }).json()
        run = self.client.post(f"/api/routines/{routine['id']}/run?duration_seconds=8").json()
        completed = self.wait_run(run["id"], "complete")
        prior_video = self.client.get("/api/videos").json()[0]
        skill_b = self.client.post("/api/skills", headers=actor, json={
            "name": "Replacement", "instructions": "Use a red paper and small objects.",
        }).json()
        updated = self.client.put(f"/api/styles/{style['id']}/skill", headers=actor, json={"skill_id": skill_b["id"]}).json()
        self.assertEqual(updated["skill_id"], skill_b["id"])
        self.assertEqual(self.client.get("/api/videos").json()[0]["skill_id_snapshot"], old_skill["id"])
        second = self.client.post(f"/api/routines/{routine['id']}/run?duration_seconds=8").json()
        self.assertEqual(second["skill_id_snapshot"], skill_b["id"])
        self.wait_run(second["id"], "complete")
        self.assertEqual(prior_video["skill_id_snapshot"], old_skill["id"])

    def test_routine_schedule_persists_ideas_and_updates_cursor_safely(self) -> None:
        style, _ = self.seed_refs()
        schedule = {"enabled": True, "days": [0, 2, 4], "local_time": "09:30", "per_day": 2, "source": "idea_list", "timezone": "Asia/Riyadh"}
        created_response = self.client.post("/api/routines", json={
            "name": "Scheduled ideas", "style_id": style["id"], "video_format": "short",
            "duration_seconds": 45, "ideas": ["A folded paper map", "A cube on a receipt"], "schedule": schedule,
        })
        self.assertEqual(created_response.status_code, 201, created_response.text)
        routine = created_response.json()
        self.assertEqual(routine["schedule"], schedule)
        self.assertEqual(routine["ideas"], ["A folded paper map", "A cube on a receipt"])
        self.assertEqual(routine["idea_cursor"], 0)
        update = {"name": routine["name"], "style_id": style["id"], "video_format": "short", "duration_seconds": 45, "ideas": ["Replacement idea"], "schedule": schedule}
        changed = self.client.put(f"/api/routines/{routine['id']}", json=update)
        self.assertEqual(changed.status_code, 200, changed.text)
        self.assertEqual(changed.json()["idea_cursor"], 0)
        self.assertIsNone(changed.json()["last_scheduled_on"])

    def test_manual_routine_runs_take_next_saved_idea_and_advance_cursor(self) -> None:
        style, _ = self.seed_refs()
        created = self.client.post("/api/routines", json={
            "name": "Idea queue", "style_id": style["id"], "video_format": "short",
            "review_mode": "hands_off", "duration_seconds": 8, "ideas": ["First idea", "Second idea"],
        }).json()
        first = self.client.post(f"/api/routines/{created['id']}/run").json()
        completed = self.wait_run(first["id"], "complete")
        self.assertEqual(completed["prompt"], "First idea")
        self.assertEqual(completed["duration_seconds"], 8)
        routine = self.client.get("/api/routines").json()[0]
        self.assertEqual(routine["idea_cursor"], 1)
        second = self.client.post(f"/api/routines/{created['id']}/run").json()
        self.assertEqual(self.wait_run(second["id"], "complete")["prompt"], "Second idea")
        exhausted = self.client.post(f"/api/routines/{created['id']}/run")
        self.assertEqual(exhausted.status_code, 409)

    def test_scheduled_batch_uses_only_saved_ideas_and_claims_one_date(self) -> None:
        style, _ = self.seed_refs()
        response = self.client.post("/api/routines", json={
            "name": "Batch", "style_id": style["id"], "video_format": "short",
            "duration_seconds": 22, "ideas": ["one", "two", "three"],
            "schedule": {"enabled": True, "days": [0, 1, 2, 3, 4, 5, 6], "local_time": "09:00", "per_day": 3, "source": "idea_list", "timezone": "UTC"},
        })
        self.assertEqual(response.status_code, 201, response.text)
        routine = main._get("routine", response.json()["id"], main.Routine)
        bodies = []
        due = DueRoutine(scheduled_on=date(2026, 12, 10), catch_up=False, count=3)
        with patch.object(main, "_start_workflow", side_effect=lambda body, actor: bodies.append((body, actor))):
            main._run_scheduled_routine(routine, due)
            main._run_scheduled_routine(routine, due)
        self.assertEqual([body.prompt for body, _ in bodies], ["one", "two", "three"])
        stored = main._get("routine", routine.id, main.Routine)
        self.assertEqual(stored.idea_cursor, 3)
        self.assertEqual(stored.last_scheduled_on, "2026-12-10")

    def test_schedule_rejects_unavailable_source_and_empty_idea_list(self) -> None:
        style, _ = self.seed_refs()
        base = {"name": "Unavailable", "style_id": style["id"], "video_format": "short"}
        for schedule in (
            {"enabled": True, "days": [0], "source": "recordings_folder", "timezone": "UTC"},
            {"enabled": True, "days": [0], "source": "idea_list", "timezone": "UTC"},
        ):
            response = self.client.post("/api/routines", json={**base, "schedule": schedule})
            self.assertEqual(response.status_code, 422)


if __name__ == "__main__":
    unittest.main()
