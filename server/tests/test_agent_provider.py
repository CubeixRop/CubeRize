"""Provider setup, transport, and real agent-stage handoff tests."""

from __future__ import annotations

import io
import json
import os
import time
import unittest
from unittest.mock import patch
from urllib.error import URLError

from app.agents import AgentProviderError, ChatCompletionClient, ProviderConfig


class AgentProviderTests(unittest.TestCase):
    def test_unconfigured_provider_status_does_not_expose_secrets(self) -> None:
        with patch.dict(os.environ, {
            "CUBERIZE_AI_BASE_URL": "",
            "CUBERIZE_AI_MODEL": "",
            "CUBERIZE_AI_API_KEY": "should-not-appear",
        }, clear=False):
            status = ProviderConfig.from_environment().status()
        self.assertFalse(status["configured"])
        self.assertNotIn("should-not-appear", json.dumps(status))

    def test_chat_completion_uses_header_and_never_returns_credential(self) -> None:
        config = ProviderConfig(
            "http://127.0.0.1:11434/v1", "local-model", "local-test-key", 2,
        )
        response = io.BytesIO(b'{"choices":[{"message":{"content":"Generated narration"}}]}')
        with patch("app.agents.urlopen", return_value=response) as open_url:
            result = ChatCompletionClient(config).complete("system", "user")
        request = open_url.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/v1/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer local-test-key")
        self.assertEqual(payload["model"], "local-model")
        self.assertEqual(result, "Generated narration")
        self.assertNotIn("local-test-key", json.dumps(config.status()))

    def test_provider_network_error_is_sanitized(self) -> None:
        config = ProviderConfig("https://provider.example/v1", "model", "hidden-key", 2)
        with patch("app.agents.urlopen", side_effect=URLError("hidden-key must not escape")):
            with self.assertRaises(AgentProviderError) as raised:
                ChatCompletionClient(config).complete("system", "user")
        self.assertNotIn("hidden-key", str(raised.exception))

    def test_run_hands_off_through_script_storyboard_and_visual_agents(self) -> None:
        # Reuse the workflow's public API test harness and its fake MP4 renderer.
        from app import main
        from test_workflow import CubeRizeWorkflowTests

        test_class = CubeRizeWorkflowTests
        test_class.setUpClass()
        test = test_class(methodName="test_key_checkpoints_and_video_skill_snapshot")
        try:
            with main._connect() as conn:
                conn.execute("DELETE FROM records")
            main._initialize()
            _, saved_skill = test.seed_refs()
            with patch.dict(os.environ, {
                "CUBERIZE_AI_BASE_URL": "http://127.0.0.1:11434/v1",
                "CUBERIZE_AI_MODEL": "test-model",
                "CUBERIZE_AI_API_KEY": "test-key",
            }, clear=False):
                user_payloads: list[str] = []
                def generate(_client, system: str, _user: str, **_kwargs: object) -> str:
                    user_payloads.append(_user)
                    if "Script Writer agent" in system:
                        return "The paper map unfolds. A cube crosses the desk."
                    if "Storyboard agent" in system:
                        return json.dumps({"scenes": [
                            {"narration": "The paper map unfolds.", "visual": "Paper map", "duration_seconds": 1},
                            {"narration": "A cube crosses the desk.", "visual": "Cube", "duration_seconds": 1},
                        ]})
                    if "Visual Director agent" in system:
                        return json.dumps({"visuals": [
                            "A folded paper map opens on a wooden desk.",
                            "A colored cube rolls across a printed route.",
                        ]})
                    raise AssertionError("Unexpected agent role")

                with patch("app.agents.ChatCompletionClient.complete", autospec=True, side_effect=generate) as completion:
                    run = test.new_run("hands_off")
                    deadline = time.monotonic() + 5
                    latest = run
                    while time.monotonic() < deadline:
                        latest = test.client.get(f"/api/runs/{run['id']}").json()
                        if latest["state"] in {"complete", "failed"}:
                            break
                        time.sleep(0.02)

                    self.assertEqual(latest["state"], "complete", latest)
                    self.assertEqual([stage["result"]["mode"] for stage in latest["stages"][:3]], ["model"] * 3)
                    self.assertEqual(completion.call_count, 3)
                    self.assertTrue(all("style_skill_instructions" in payload for payload in user_payloads))
                    self.assertTrue(any(saved_skill["instructions"] in payload for payload in user_payloads))
                    video = test.client.get("/api/videos").json()[0]
                    self.assertEqual(video["scenes"][0]["narration"], "The paper map unfolds.")
                    self.assertEqual(video["scenes"][1]["visual"], "A colored cube rolls across a printed route.")
                    self.assertTrue(main._capabilities()["agent_provider"]["configured"])
        finally:
            test_class.tearDownClass()


if __name__ == "__main__":
    unittest.main()
