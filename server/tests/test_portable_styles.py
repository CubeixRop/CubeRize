"""Portable style files transfer data between independent local libraries."""

from __future__ import annotations

import copy
import gc
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

from app import main


class PortableStyleTests(unittest.TestCase):
    def setUp(self) -> None:
        self.directory = tempfile.TemporaryDirectory(prefix="cuberize-portable-tests-")
        self.addCleanup(self.directory.cleanup)
        self.database = Path(self.directory.name) / "creator.db"
        database_patch = patch.object(main, "_db_path", side_effect=lambda: self.database)
        database_patch.start()
        self.addCleanup(database_patch.stop)
        # sqlite3's transaction context manager does not close the connection.
        # Collect released temporary DB handles before Windows removes them.
        self.addCleanup(gc.collect)
        # These tests do not start workers, a scheduler, or an AI provider.
        self.client = TestClient(main.app, raise_server_exceptions=False)
        self.addCleanup(self.client.close)
        self.owner = {"X-Actor-Id": "creator"}
        self.recipient = {"X-Actor-Id": "recipient"}

    @staticmethod
    def bundle() -> dict:
        return {
            "format": "cuberize-style",
            "format_version": 1,
            "shared_with": "everyone",
            "style": {"name": "Paper scenes", "category": "Objects"},
            "skill": {
                "name": "Paper scene instructions",
                "instructions": "Show visible paper objects and simple actions.",
                "description": "A portable paper scene recipe.",
            },
            "provenance": {
                "style_name": "Paper scenes",
                "style_version": 3,
                "skill_name": "Paper scene instructions",
                "skill_version": 1,
                "exported_at": "2026-12-11T09:00:00Z",
            },
        }

    def create_style(self, visibility: str = "private", headers: dict | None = None) -> tuple[dict, dict]:
        actor = self.owner if headers is None else headers
        skill_response = self.client.post("/api/skills", headers=actor, json=self.bundle()["skill"])
        self.assertEqual(skill_response.status_code, 201, skill_response.text)
        skill = skill_response.json()
        style_response = self.client.post("/api/styles", headers=actor, json={
            **self.bundle()["style"], "skill_id": skill["id"], "visibility": visibility,
        })
        self.assertEqual(style_response.status_code, 201, style_response.text)
        return style_response.json(), skill

    def counts(self) -> tuple[int, int]:
        return len(main._all("style", main.Style)), len(main._all("skill", main.Skill))

    def test_export_requires_creator_and_explicit_everyone_visibility(self) -> None:
        style, skill = self.create_style()
        path = f"/api/styles/{style['id']}/export"
        self.assertEqual(self.client.get(path, headers=self.owner).status_code, 409)
        denied = self.client.patch(f"/api/styles/{style['id']}", headers=self.recipient, json={"visibility": "everyone"})
        self.assertEqual(denied.status_code, 403)
        shared = self.client.patch(f"/api/styles/{style['id']}", headers=self.owner, json={"visibility": "everyone"})
        self.assertEqual(shared.status_code, 200, shared.text)
        self.assertEqual(self.client.get(path, headers=self.recipient).status_code, 403)
        exported = self.client.get(path, headers=self.owner)
        self.assertEqual(exported.status_code, 200, exported.text)
        self.assertIn("attachment", exported.headers["content-disposition"])
        self.assertIn(".json", exported.headers["content-disposition"])
        self.assertIn("application/json", exported.headers["content-type"])
        data = exported.json()
        self.assertEqual(data["format"], "cuberize-style")
        self.assertEqual(data["format_version"], 1)
        self.assertEqual(data["shared_with"], "everyone")
        self.assertEqual(data["style"], self.bundle()["style"])
        self.assertEqual(data["skill"], self.bundle()["skill"])
        self.assertEqual(data["provenance"]["style_version"], style["version"])
        self.assertEqual(data["provenance"]["skill_version"], skill["version"])
        self.assertNotIn("owner_id", exported.text)
        self.assertNotIn(style["id"], exported.text)
        self.assertNotIn(skill["id"], exported.text)

    def test_another_creators_shared_skill_cannot_be_exported_as_ones_own(self) -> None:
        _, skill = self.create_style("everyone")
        response = self.client.post("/api/styles", headers=self.recipient, json={
            "name": "Reference to someone else's skill", "skill_id": skill["id"], "visibility": "everyone",
        })
        self.assertEqual(response.status_code, 201, response.text)
        exported = self.client.get(f"/api/styles/{response.json()['id']}/export", headers=self.recipient)
        self.assertEqual(exported.status_code, 403)

    def test_undefined_style_cannot_produce_a_portable_file(self) -> None:
        now = main._now()
        style = main.Style(
            id="undefined-style", name="Undefined", owner_id="creator", visibility="everyone",
            needs_definition=True, created_at=now, updated_at=now,
        )
        main._save("style", style)
        self.assertEqual(self.client.get(f"/api/styles/{style.id}/export", headers=self.owner).status_code, 409)
        self.assertEqual(self.client.get("/api/styles/missing/export", headers=self.owner).status_code, 404)

    def test_round_trip_to_another_installation_creates_editable_private_copies(self) -> None:
        original_style, original_skill = self.create_style("everyone")
        exported = self.client.get(f"/api/styles/{original_style['id']}/export", headers=self.owner)
        self.assertEqual(exported.status_code, 200, exported.text)
        source_database = self.database
        self.database = Path(self.directory.name) / "recipient.db"
        self.assertEqual(self.counts(), (0, 0))
        response = self.client.post("/api/styles/import", headers=self.recipient, content=exported.content)
        self.assertEqual(response.status_code, 201, response.text)
        imported = response.json()
        self.assertNotEqual(imported["id"], original_style["id"])
        self.assertNotEqual(imported["skill_id"], original_skill["id"])
        self.assertEqual(imported["owner_id"], "recipient")
        self.assertEqual(imported["visibility"], "private")
        self.assertEqual(imported["version"], 1)
        self.assertFalse(imported["needs_definition"])
        self.assertEqual(imported["imported_from"], exported.json()["provenance"])
        imported_skills = self.client.get("/api/skills", headers=self.recipient).json()
        self.assertEqual(len(imported_skills), 1)
        self.assertEqual(imported_skills[0]["owner_id"], "recipient")
        self.assertEqual(imported_skills[0]["instructions"], original_skill["instructions"])
        # A second import has its own IDs and does not overwrite the first copy.
        repeated = self.client.post("/api/styles/import", headers=self.recipient, content=exported.content)
        self.assertEqual(repeated.status_code, 201, repeated.text)
        self.assertNotEqual(repeated.json()["id"], imported["id"])
        self.assertNotEqual(repeated.json()["skill_id"], imported["skill_id"])
        self.assertEqual(self.counts(), (2, 2))
        self.assertEqual(self.client.get("/api/styles", headers=self.owner).json(), [])
        self.assertEqual(self.client.get(f"/api/styles/{imported['id']}/export", headers=self.recipient).status_code, 409)
        replacement = self.client.post("/api/skills", headers=self.recipient, json={
            "name": "Local revision", "instructions": "Show an origami cube opening.",
        }).json()
        edited = self.client.put(f"/api/styles/{imported['id']}/skill", headers=self.recipient, json={"skill_id": replacement["id"]})
        self.assertEqual(edited.status_code, 200, edited.text)
        self.assertEqual(edited.json()["skill_id"], replacement["id"])
        self.assertEqual(edited.json()["imported_from"], imported["imported_from"])
        self.database = source_database
        self.assertEqual(main._get("style", original_style["id"], main.Style).skill_id, original_skill["id"])

    def test_private_copy_replacement_affects_future_routine_runs_only(self) -> None:
        imported_response = self.client.post("/api/styles/import", headers=self.recipient, json=self.bundle())
        self.assertEqual(imported_response.status_code, 201, imported_response.text)
        imported = imported_response.json()
        routine_response = self.client.post("/api/routines", headers=self.recipient, json={
            "name": "Paper routine", "style_id": imported["id"], "video_format": "short",
            "prompt": "A paper cube unfolds on a table.", "duration_seconds": 8,
        })
        self.assertEqual(routine_response.status_code, 201, routine_response.text)
        path = f"/api/routines/{routine_response.json()['id']}/run"
        with patch.object(main, "_workflow", Mock()):
            first = self.client.post(path, headers=self.recipient)
            self.assertEqual(first.status_code, 202, first.text)
            old_video = main._get("video", first.json()["video_id"], main.Video).model_dump(mode="json")
            replacement = self.client.post("/api/skills", headers=self.recipient, json={
                "name": "Revised paper action", "instructions": "Show a printed receipt folding into a cube.",
            }).json()
            replaced = self.client.put(f"/api/styles/{imported['id']}/skill", headers=self.recipient, json={"skill_id": replacement["id"]})
            self.assertEqual(replaced.status_code, 200, replaced.text)
            second = self.client.post(path, headers=self.recipient)
            self.assertEqual(second.status_code, 202, second.text)
        latest_video = main._get("video", second.json()["video_id"], main.Video)
        self.assertEqual(first.json()["skill_id_snapshot"], imported["skill_id"])
        self.assertEqual(second.json()["skill_id_snapshot"], replacement["id"])
        self.assertEqual(latest_video.skill_instructions_snapshot, replacement["instructions"])
        self.assertEqual(main._get("video", old_video["id"], main.Video).model_dump(mode="json"), old_video)
        self.assertEqual(old_video["skill_instructions_snapshot"], self.bundle()["skill"]["instructions"])

    def test_invalid_bundle_fields_leave_the_library_unchanged(self) -> None:
        cases = [
            (("format",), "other-format"),
            (("format_version",), 2),
            (("format_version",), True),
            (("format_version",), "1"),
            (("format_version",), 1.0),
            (("shared_with",), "private"),
            (("owner_id",), "impersonated-creator"),
            (("style", "id"), "existing-style"),
            (("style", "name"), " \n\t"),
            (("style", "name"), "x" * 121),
            (("style", "category"), "x" * 81),
            (("skill", "name"), ""),
            (("skill", "name"), "x" * 121),
            (("skill", "instructions"), "\t \n"),
            (("skill", "instructions"), "x" * 40_001),
            (("skill", "description"), "x" * 1001),
            (("skill", "path"), "C:\\outside\\SKILL.md"),
            (("skill", "url"), "https://example.invalid/skill"),
            (("provenance", "style_name"), " "),
            (("provenance", "style_version"), 0),
            (("provenance", "skill_version"), True),
            (("provenance", "exported_at"), "not-a-date"),
        ]
        self.create_style()
        for field, value in cases:
            with self.subTest(field=field, value_type=type(value).__name__):
                payload = copy.deepcopy(self.bundle())
                parent = payload
                for key in field[:-1]:
                    parent = parent[key]
                parent[field[-1]] = value
                response = self.client.post("/api/styles/import", headers=self.recipient, json=payload)
                self.assertEqual(response.status_code, 422, response.text)
                self.assertEqual(self.counts(), (1, 1))

    def test_malformed_ambiguous_and_deep_json_are_rejected_without_inserts(self) -> None:
        valid = json.dumps(self.bundle())
        bodies = [
            b"{", b"[]", b"null", b"\xff", b"",
            valid.replace('"format_version": 1', '"format_version": 1, "format_version": 1').encode(),
            valid.replace('"category": "Objects"', '"category": "Objects", "category": "Objects"').encode(),
            valid.replace('"format_version": 1', '"format_version": NaN').encode(),
            valid.replace('"format_version": 1', '"format_version": Infinity').encode(),
            valid.replace('Show visible paper objects and simple actions.', r'\ud800').encode(),
            valid.replace('"category": "Objects"', r'"category": "\udfff"').encode(),
            ("[" * 1500 + "0" + "]" * 1500).encode(),
        ]
        for index, body in enumerate(bodies):
            with self.subTest(body_index=index):
                response = self.client.post("/api/styles/import", headers=self.recipient, content=body)
                self.assertEqual(response.status_code, 422, response.text)
                self.assertEqual(self.counts(), (0, 0))

    def test_body_limit_is_enforced_for_chunked_and_false_content_length(self) -> None:
        for headers in ({}, {"Content-Length": "1"}):
            with self.subTest(headers=headers):
                request = self.client.build_request(
                    "POST", "/api/styles/import", headers={**self.recipient, **headers},
                    content=iter([b" " * 131_072, b" " * 131_072, b" "]),
                )
                if not headers:
                    self.assertNotIn("content-length", request.headers)
                response = self.client.send(request)
                self.assertEqual(response.status_code, 413, response.text)
                self.assertEqual(self.counts(), (0, 0))

    def test_import_is_atomic_when_style_storage_fails(self) -> None:
        with main._connect() as connection:
            connection.execute(
                "CREATE TRIGGER refuse_style BEFORE INSERT ON records "
                "WHEN NEW.kind = 'style' BEGIN SELECT RAISE(ABORT, 'test storage failure'); END"
            )
        response = self.client.post("/api/styles/import", headers=self.recipient, json=self.bundle())
        self.assertGreaterEqual(response.status_code, 400)
        self.assertEqual(self.counts(), (0, 0), "A failed style save must not leave an orphan skill")


if __name__ == "__main__":
    unittest.main()
