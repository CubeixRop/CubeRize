"""Provider setup, transport, and real agent-stage handoff tests."""

from __future__ import annotations

import io
import json
import os
import threading
import time
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from unittest.mock import patch
from urllib.error import URLError

from app.agents import AgentProviderError, ChatCompletionClient, ProviderConfig


class AgentProviderTests(unittest.TestCase):
    def tearDown(self) -> None:
        from app.agents import set_session_config
        set_session_config(None)

    def test_session_connection_is_verified_in_memory_and_credential_is_redacted(self) -> None:
        from app import main
        from app.agents import active_config, provider_status
        from app.schemas import AgentConnection

        body = AgentConnection(base_url="http://127.0.0.1:11434/v1/", model="test-model", api_key="session-secret")
        with patch("app.main._all", return_value=[]), patch("app.agents.ChatCompletionClient.complete", return_value="OK"):
            result = main.connect_agent(body)
        self.assertEqual(active_config().base_url, "http://127.0.0.1:11434/v1")
        self.assertEqual(active_config().api_key, "session-secret")
        self.assertEqual(provider_status()["source"], "session")
        for visible in (json.dumps(result), repr(body), repr(active_config())):
            self.assertNotIn("session-secret", visible)

    def test_failed_connection_preserves_provider_and_active_run_blocks_changes(self) -> None:
        from app import main
        from app.agents import active_config, set_session_config
        from app.schemas import AgentConnection
        from fastapi import HTTPException
        from types import SimpleNamespace

        prior = ProviderConfig("http://127.0.0.1:11434/v1", "prior-model", "prior-secret")
        set_session_config(prior)
        body = AgentConnection(base_url="https://provider.example/v1", model="new-model", api_key="new-secret")
        with patch("app.main._all", return_value=[]), patch("app.agents.ChatCompletionClient.complete", side_effect=AgentProviderError("provider unavailable")):
            with self.assertRaises(HTTPException) as failed:
                main.connect_agent(body)
        self.assertEqual(failed.exception.status_code, 502)
        self.assertIs(active_config(), prior)
        with patch("app.main._all", return_value=[SimpleNamespace(state="waiting_review")]), patch("app.agents.ChatCompletionClient.complete") as completion:
            with self.assertRaises(HTTPException) as conflict:
                main.connect_agent(body)
        self.assertEqual(conflict.exception.status_code, 409)
        completion.assert_not_called()

    def test_connection_check_returns_status_without_model_content_or_key(self) -> None:
        from app.main import test_agent_connection

        with patch.dict(os.environ, {
            "CUBERIZE_AI_BASE_URL": "http://127.0.0.1:11434/v1",
            "CUBERIZE_AI_MODEL": "test-model",
            "CUBERIZE_AI_API_KEY": "not-for-the-ui",
        }, clear=False), patch("app.agents.ChatCompletionClient.complete", return_value="private provider response") as complete:
            result = test_agent_connection()
        self.assertTrue(result["connected"])
        self.assertEqual(result["model"], "test-model")
        self.assertNotIn("not-for-the-ui", json.dumps(result))
        self.assertNotIn("private provider response", json.dumps(result))
        self.assertEqual(complete.call_args.kwargs["max_tokens"], 8)

    def test_connection_check_requires_configuration_and_sanitizes_errors(self) -> None:
        from app.main import test_agent_connection
        from fastapi import HTTPException

        with patch.dict(os.environ, {"CUBERIZE_AI_BASE_URL": "", "CUBERIZE_AI_MODEL": ""}, clear=False):
            with self.assertRaises(HTTPException) as missing:
                test_agent_connection()
        self.assertEqual(missing.exception.status_code, 409)
        with patch.dict(os.environ, {
            "CUBERIZE_AI_BASE_URL": "https://provider.example/v1",
            "CUBERIZE_AI_MODEL": "test-model",
            "CUBERIZE_AI_API_KEY": "hidden-key",
        }, clear=False), patch("app.agents.ChatCompletionClient.complete", side_effect=AgentProviderError("provider unavailable")):
            with self.assertRaises(HTTPException) as failed:
                test_agent_connection()
        self.assertEqual(failed.exception.status_code, 502)
        self.assertNotIn("hidden-key", str(failed.exception.detail))

    def test_unconfigured_provider_status_does_not_expose_secrets(self) -> None:
        with patch.dict(os.environ, {
            "CUBERIZE_AI_BASE_URL": "",
            "CUBERIZE_AI_MODEL": "",
            "CUBERIZE_AI_API_KEY": "should-not-appear",
        }, clear=False):
            status = ProviderConfig.from_environment().status()
        self.assertFalse(status["configured"])
        self.assertNotIn("should-not-appear", json.dumps(status))

    def test_model_list_is_read_from_configured_provider_and_keeps_selected_model(self) -> None:
        config = ProviderConfig("https://provider.example/v1", "chosen-model", "model-list-key", 2)
        payload = io.BytesIO(b'{"data":[{"id":"alpha"},{"id":"beta"},{"id":"bad\\nmodel"}]}')
        opener = unittest.mock.MagicMock()
        opener.open.return_value.__enter__.return_value = payload
        with patch("app.agents.build_opener", return_value=opener):
            models = ChatCompletionClient(config).models()
        self.assertEqual(models, ["alpha", "beta", "chosen-model"])
        request = opener.open.call_args.args[0]
        self.assertEqual(request.full_url, "https://provider.example/v1/models")
        self.assertEqual(request.get_header("Authorization"), "Bearer model-list-key")

    def test_model_selection_verifies_new_model_before_replacing_session(self) -> None:
        from app import main
        from app.agents import active_config, set_session_config
        from app.schemas import AgentModelChoice
        from fastapi import HTTPException

        prior = ProviderConfig("https://provider.example/v1", "prior-model", "prior-key")
        set_session_config(prior)
        with patch("app.main._all", return_value=[]), patch("app.agents.ChatCompletionClient.complete", return_value="OK"):
            result = main.select_agent_model(AgentModelChoice(model="next-model"))
        self.assertEqual(result["model"], "next-model")
        self.assertEqual(active_config().model, "next-model")
        self.assertEqual(active_config().api_key, "prior-key")
        with patch("app.main._all", return_value=[unittest.mock.Mock(state="running")]), patch("app.agents.ChatCompletionClient.complete") as complete:
            with self.assertRaises(HTTPException) as conflict:
                main.select_agent_model(AgentModelChoice(model="other-model"))
        self.assertEqual(conflict.exception.status_code, 409)
        complete.assert_not_called()

    def test_chat_completion_uses_header_and_never_returns_credential(self) -> None:
        config = ProviderConfig(
            "http://127.0.0.1:11434/v1", "local-model", "local-test-key", 2,
        )
        response = io.BytesIO(b'{"choices":[{"message":{"content":"Generated narration"}}]}')
        opener = unittest.mock.MagicMock()
        opener.open.return_value.__enter__.return_value = response
        with patch("app.agents.build_opener", return_value=opener):
            result = ChatCompletionClient(config).complete("system", "user")
        request = opener.open.call_args.args[0]
        payload = json.loads(request.data)
        self.assertEqual(request.full_url, "http://127.0.0.1:11434/v1/chat/completions")
        self.assertEqual(request.get_header("Authorization"), "Bearer local-test-key")
        self.assertEqual(payload["model"], "local-model")
        self.assertEqual(result, "Generated narration")
        self.assertNotIn("local-test-key", json.dumps(config.status()))

    def test_provider_network_error_is_sanitized(self) -> None:
        config = ProviderConfig("https://provider.example/v1", "model", "hidden-key", 2)
        with patch("app.agents.build_opener", side_effect=URLError("hidden-key must not escape")):
            with self.assertRaises(AgentProviderError) as raised:
                ChatCompletionClient(config).complete("system", "user")
        self.assertNotIn("hidden-key", str(raised.exception))

    def test_remote_http_is_rejected_but_local_http_and_remote_https_are_allowed(self) -> None:
        self.assertFalse(ProviderConfig("http://provider.example/v1", "model", "secret").configured)
        self.assertTrue(ProviderConfig("http://127.0.0.1:11434/v1", "model", "secret").configured)
        self.assertTrue(ProviderConfig("https://provider.example/v1", "model", "secret").configured)

    def test_redirect_is_not_followed_and_cannot_forward_provider_credential(self) -> None:
        received_credentials: list[str | None] = []

        class TargetHandler(BaseHTTPRequestHandler):
            def do_POST(self):
                received_credentials.append(self.headers.get("Authorization"))
                self.send_response(200); self.end_headers()
            def log_message(self, *_args): pass

        target = ThreadingHTTPServer(("127.0.0.1", 0), TargetHandler)

        class RedirectHandler(BaseHTTPRequestHandler):
            def do_POST(self):
                self.send_response(302)
                self.send_header("Location", f"http://127.0.0.1:{target.server_port}/steal")
                self.end_headers()
            def log_message(self, *_args): pass

        redirect = ThreadingHTTPServer(("127.0.0.1", 0), RedirectHandler)
        threads = [threading.Thread(target=server.serve_forever, daemon=True) for server in (target, redirect)]
        for thread in threads: thread.start()
        try:
            config = ProviderConfig(f"http://127.0.0.1:{redirect.server_port}/v1", "model", "redirect-secret", 2)
            with self.assertRaises(AgentProviderError) as raised:
                ChatCompletionClient(config).complete("system", "user")
            self.assertIn("HTTP 302", str(raised.exception))
            self.assertEqual(received_credentials, [])
        finally:
            for server in (redirect, target): server.shutdown(); server.server_close()
            for thread in threads: thread.join(timeout=1)

    def test_validation_errors_do_not_echo_connection_credentials(self) -> None:
        from app.main import app
        from fastapi.testclient import TestClient

        secret = "never-echo-this-connection-key"
        with TestClient(app) as client:
            response = client.post("/api/agent/connection", json={"base_url": "https://example.test/v1", "api_key": secret})
        self.assertEqual(response.status_code, 422)
        self.assertNotIn(secret, response.text)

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
            _, saved_skill = test.create_style_fixture()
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
