"""Vendor mode contracts and actual workflow-to-provider handoff coverage."""
from __future__ import annotations

import io
import json
import threading
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.error import HTTPError

from pydantic import ValidationError
from app.agents import AgentProviderError, ChatCompletionClient, ProviderConfig, model_controls
from app.schemas import AgentMode, RoutineSpace
from app.workflow import WorkflowManager, agent_mode_for_stage
from test_run_guidance import fixture_run, fixture_video


class AgentModeTests(unittest.TestCase):
    def capture(self, config, **settings):
        requests = []
        payload = {"content": [{"type": "thinking", "thinking": "not output"}, {"type": "text", "text": "A paper map opens."}]} if config.protocol == "anthropic" else {"choices": [{"message": {"content": "A paper map opens."}}]}
        def open_request(request, **_kwargs):
            requests.append(request)
            return io.BytesIO(json.dumps(payload).encode())
        with patch("app.agents.build_opener", return_value=SimpleNamespace(open=open_request)):
            answer = ChatCompletionClient(config).complete("Write narration", "A map", **settings)
        return answer, requests[0], json.loads(requests[0].data)

    def test_official_model_capabilities_do_not_apply_to_lookalike_gateway(self):
        official = ProviderConfig("https://api.openai.com/v1", "gpt-6.1-sol", "")
        self.assertEqual(model_controls(official)["effort_options"], ["auto", "low", "medium", "high", "xhigh", "max"])
        self.assertEqual(model_controls(ProviderConfig("https://gateway.example/v1", "gpt-6.1-sol", ""))["effort_options"], ["auto"])
        self.assertEqual(model_controls(ProviderConfig("https://api.openai.com/v1", "unverified-future-model", ""))["effort_options"], ["auto"])

    def test_openai_reasoning_payload_applies_requested_effort_and_compatible_token_limit(self):
        answer, request, body = self.capture(ProviderConfig("https://api.openai.com/v1", "gpt-6.1-sol", "test-only"), effort="xhigh")
        self.assertEqual(answer, "A paper map opens.")
        self.assertEqual(body["reasoning_effort"], "xhigh")
        self.assertIn("max_completion_tokens", body)
        self.assertNotIn("max_tokens", body)
        self.assertNotIn("temperature", body)
        self.assertEqual(request.get_header("Authorization"), "Bearer test-only")

    def test_unsupported_modes_fail_before_transmitting_a_request(self):
        for config, settings in [
            (ProviderConfig("https://gateway.example/v1", "gpt-6.1-sol", ""), {"effort": "high"}),
            (ProviderConfig("https://api.openai.com/v1", "gpt-6.1-sol", ""), {"effort": "none"}),
            (ProviderConfig("https://api.anthropic.com/v1", "claude-opus-4-6", ""), {"effort": "xhigh"}),
            (ProviderConfig("https://api.anthropic.com/v1", "claude-opus-5-5", ""), {"thinking": "disabled"}),
        ]:
            with self.subTest(config=config.model, settings=settings), patch("app.agents.build_opener") as opener:
                with self.assertRaises(AgentProviderError):
                    ChatCompletionClient(config).complete("system", "user", **settings)
                opener.assert_not_called()

    def test_anthropic_effort_and_thinking_use_native_contract_and_only_return_text(self):
        answer, request, body = self.capture(ProviderConfig("https://api.anthropic.com/v1", "claude-sonnet-5-5", "test-only"), effort="xhigh", thinking="adaptive")
        self.assertEqual(request.full_url, "https://api.anthropic.com/v1/messages")
        self.assertEqual(request.get_header("X-api-key"), "test-only")
        self.assertEqual(request.get_header("Anthropic-version"), "2023-06-01")
        self.assertIsNone(request.get_header("Authorization"))
        self.assertEqual(body["output_config"], {"effort": "xhigh"})
        self.assertEqual(body["thinking"], {"type": "adaptive"})
        self.assertEqual(body["system"], "Write narration")
        self.assertEqual(answer, "A paper map opens.")
        self.assertNotIn("thinking", answer)

    def test_claude_thinking_combinations_and_manual_budget_are_validated(self):
        config = ProviderConfig("https://api.anthropic.com/v1", "claude-sonnet-5-5", "")
        with self.assertRaisesRegex(AgentProviderError, "adaptive"):
            self.capture(config, effort="max", thinking="between_tools")
        _, _, body = self.capture(config, effort="medium", thinking="between_tools")
        self.assertEqual(body["thinking"], {"type": "between_tools"})
        _, _, body = self.capture(ProviderConfig("https://api.anthropic.com/v1", "claude-opus-4-6", ""), effort="max", thinking="disabled")
        self.assertEqual(body["thinking"], {"type": "disabled"})
        _, _, body = self.capture(ProviderConfig("https://api.anthropic.com/v1", "claude-opus-4-5", ""), effort="high", thinking="enabled", budget_tokens=4096)
        self.assertEqual(body["thinking"], {"type": "enabled", "budget_tokens": 4096})
        self.assertGreater(body["max_tokens"], 4096)
        with self.assertRaises(ValidationError):
            AgentMode(thinking="enabled", budget_tokens=100)
        with self.assertRaises(ValidationError):
            AgentMode(effort="ultra")
        with self.assertRaises(ValidationError):
            RoutineSpace(id="desk", name="Desk", agent_modes={"audio": AgentMode(effort="high")})

    def test_anthropic_model_discovery_uses_its_own_headers(self):
        config = ProviderConfig("https://api.anthropic.com/v1", "claude-sonnet-5-5", "test-only")
        requests = []
        def open_request(request, **_kwargs):
            requests.append(request)
            return io.BytesIO(json.dumps({"data": [{"id": "claude-opus-5-5"}]}).encode())
        with patch("app.agents.build_opener", return_value=SimpleNamespace(open=open_request)):
            models = ChatCompletionClient(config).models()
        self.assertIn("claude-opus-5-5", models)
        self.assertEqual(requests[0].get_header("X-api-key"), "test-only")
        self.assertEqual(requests[0].get_header("Anthropic-version"), "2023-06-01")

    def test_provider_rejection_keeps_saved_mode_and_does_not_echo_error_body_or_retry(self):
        config = ProviderConfig("https://api.anthropic.com/v1", "claude-opus-5-5", "private-test-value")
        rejection = HTTPError("https://api.anthropic.com/v1/messages", 400, "bad mode", {}, io.BytesIO(b"private-provider-error-content"))
        opener = SimpleNamespace(open=lambda *_args, **_kwargs: (_ for _ in ()).throw(rejection))
        with patch("app.agents.build_opener", return_value=opener) as factory:
            with self.assertRaisesRegex(AgentProviderError, "HTTP 400") as raised:
                ChatCompletionClient(config).complete("system", "user", effort="max")
        factory.assert_called_once()
        self.assertNotIn("private", str(raised.exception))
        self.assertEqual(config.model, "claude-opus-5-5")

    def test_stage_uses_last_explicit_saved_space_mode_without_changing_snapshot(self):
        run, video = fixture_run(), fixture_video()
        run.spaces_snapshot = [RoutineSpace(id="one", name="One", agent_modes={"script": AgentMode(effort="low")}), RoutineSpace(id="two", name="Two", agent_modes={"script": AgentMode(effort="xhigh")})]
        manager = WorkflowManager(lambda _: run, lambda _: video, lambda *_: None, lambda *_: None, Path("."))
        client = SimpleNamespace(config=SimpleNamespace(configured=True))
        calls = []
        client.complete = lambda _system, _user, **kwargs: calls.append(kwargs) or "A paper map opens."
        try:
            with patch("app.workflow.ChatCompletionClient", return_value=client):
                manager._run_stage("script", run.id, threading.Event())
            self.assertEqual(calls[0]["effort"], "xhigh")
            self.assertEqual(run.spaces_snapshot[0].agent_modes["script"].effort, "low")
            self.assertEqual(agent_mode_for_stage(run, "storyboard").effort, "auto")
        finally:
            manager.close(wait=True)


if __name__ == "__main__":
    unittest.main()
