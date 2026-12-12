"""Appearance must survive service restarts and the desktop's changing port."""

import gc
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app import main


class AppearancePreferencesTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.environment = patch.dict(os.environ, {"CUBERIZE_DB_PATH": str(Path(self.directory.name) / "preferences.db")})
        self.environment.start()

    def tearDown(self):
        self.environment.stop()
        # sqlite3's transaction context does not close its connection; collect
        # unreachable handles before Windows removes the temporary database.
        gc.collect()
        self.directory.cleanup()

    def test_preferences_survive_new_client_and_origin(self):
        preferences = {"theme": "light", "animations": False, "gradient": True, "strength": 38, "start": "#aabbcc", "end": "#334455", "font": "georgia"}
        with TestClient(main.app, base_url="http://127.0.0.1:40001") as client:
            self.assertIsNone(client.get("/api/preferences/appearance").json())
            response = client.put("/api/preferences/appearance", json=preferences)
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json(), preferences)
        with TestClient(main.app, base_url="http://127.0.0.1:40002") as client:
            self.assertEqual(client.get("/api/preferences/appearance").json(), preferences)
            self.assertIsNone(client.get("/api/preferences/appearance", headers={"X-Actor-Id": "other-local-profile"}).json())

    def test_only_valid_appearance_fields_can_be_saved(self):
        with TestClient(main.app) as client:
            for invalid in [{"font": "url(invalid)"}, {"strength": 101}, {"start": "red"}, {"animations": "false"}, {"api_key": "test-only-placeholder"}]:
                self.assertEqual(client.put("/api/preferences/appearance", json=invalid).status_code, 422)
            self.assertIsNone(client.get("/api/preferences/appearance").json())


if __name__ == "__main__":
    unittest.main()
