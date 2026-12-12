"""Tests for persistent, next-stage-only user direction."""

from __future__ import annotations

import json
import threading
import unittest
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from app.schemas import AgentTaskRecord, RoutineSpace, RunGuidanceMessage, StageRecord, StageState, Video, WorkflowRun
from app.workflow import WorkflowManager


def fixture_run(state: StageState = StageState.RUNNING) -> WorkflowRun:
    now = datetime.now(timezone.utc)
    stages = [StageRecord(id=name) for name in ("script", "storyboard", "visuals", "audio", "assembly", "qa")]
    stages[0] = StageRecord(id="script", state=StageState.RUNNING)
    return WorkflowRun(
        id="run-1", owner_id="local-user", title="Paper map", video_format="short",
        style_id="style-1", style_version_snapshot=1, skill_id_snapshot="skill-1",
        skill_version_snapshot=1, prompt="A paper map opens.", review_mode="key_stages",
        duration_seconds=8, state=state, stages=stages, video_id="video-1",
        created_at=now, updated_at=now,
    )


def fixture_video() -> Video:
    return Video(
        id="video-1", owner_id="local-user", title="Paper map", style_id="style-1",
        video_format="short", skill_id_snapshot="skill-1", skill_version_snapshot=1,
        skill_instructions_snapshot="Use a paper object.", prompt="A paper map opens.",
        scenes=[], created_at=datetime.now(timezone.utc),
    )


class RunGuidanceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.run = fixture_run()
        self.video = fixture_video()
        self.saved: list[WorkflowRun] = []
        self.manager = WorkflowManager(
            lambda _id: self.run,
            lambda _id: self.video if _id == "video-1" else None,
            lambda _kind, value: self.saved.append(value),
            lambda *_args: None,
            Path("."),
            max_workers=1,
        )

    def tearDown(self) -> None:
        self.manager.close(wait=True)

    def test_assistant_identity_persists_on_the_claimed_stage_and_submitted_author_only(self) -> None:
        self.run.agent_mode = "assistant"
        self.run.review_mode = "each_stage"
        self.run.state = StageState.QUEUED
        tasks: dict[str, AgentTaskRecord] = {}

        def save_run(_kind: str, run: WorkflowRun) -> None:
            # Round-trip the persisted contract instead of relying on shared objects.
            self.run = WorkflowRun.model_validate(run.model_dump())

        self.manager.save_run = save_run
        self.manager.load_agent_task = tasks.get
        self.manager.save_agent_task = lambda _kind, task: tasks.__setitem__(task.id, AgentTaskRecord.model_validate(task.model_dump()))
        self.manager._execute("run-1", threading.Event())
        task = self.manager.get_agent_task("run-1", "codex")
        self.assertEqual(task.assistant_identity, "codex")
        self.assertEqual(self.run.stages[0].assistant_identity, "codex")
        self.assertTrue(all(stage.assistant_identity is None for stage in self.run.stages[1:]))
        self.assertEqual(self.manager.get_agent_task("run-1").assistant_identity, "codex")
        with patch.object(self.manager, "submit"):
            # A different host actually supplies the output, so its identity wins.
            self.manager.submit_agent_output("run-1", task.id, "A paper map opens.", "other")
        self.assertEqual(tasks[task.id].assistant_identity, "other")
        self.manager._execute("run-1", threading.Event())
        self.assertEqual(self.run.state, StageState.WAITING_REVIEW)
        self.assertEqual(self.run.stages[0].assistant_identity, "other")
        # Idempotent retries cannot relabel who supplied a completed stage.
        self.manager.submit_agent_output("run-1", task.id, "A paper map opens.", "codex")
        self.assertEqual(self.run.stages[0].assistant_identity, "other")

    def test_concurrent_task_claim_cannot_erase_accepted_output(self) -> None:
        self.run.agent_mode = "assistant"
        self.run.state = StageState.QUEUED
        tasks: dict[str, AgentTaskRecord] = {}

        def save_run(_kind: str, value: WorkflowRun) -> None:
            self.run = WorkflowRun.model_validate(value.model_dump())

        self.manager.save_run = save_run
        self.manager.load_agent_task = tasks.get
        self.manager.save_agent_task = lambda _kind, task: tasks.__setitem__(task.id, AgentTaskRecord.model_validate(task.model_dump()))
        self.manager._execute("run-1", threading.Event())
        task = self.manager.get_agent_task("run-1", "codex")
        read_started, release_read = threading.Event(), threading.Event()
        errors: list[BaseException] = []
        held = False

        def load_task(task_id: str) -> AgentTaskRecord | None:
            nonlocal held
            value = tasks.get(task_id)
            if threading.current_thread() is claimant and not held:
                held = True
                read_started.set()
                if not release_read.wait(3):
                    raise TimeoutError("Claim reader was not released")
            return value

        def claim() -> None:
            try:
                self.manager.get_agent_task("run-1", "codex")
            except BaseException as error:
                errors.append(error)

        claimant = threading.Thread(target=claim)
        self.manager.load_agent_task = load_task
        claimant.start()
        try:
            self.assertTrue(read_started.wait(3))
            with patch.object(self.manager, "submit"):
                self.manager.submit_agent_output("run-1", task.id, "The accepted narration.", "other")
        finally:
            release_read.set()
            claimant.join(4)
        self.assertFalse(claimant.is_alive())
        self.assertEqual(errors, [])
        self.assertEqual(tasks[task.id].status, "submitted")
        self.assertEqual(tasks[task.id].output, "The accepted narration.")
        self.assertEqual(tasks[task.id].assistant_identity, "other")

    def test_guidance_targets_next_unstarted_model_stage_and_is_persisted(self) -> None:
        added = self.manager.add_guidance("run-1", "Keep the script unchanged; use close-up map details in the storyboard.")
        self.assertEqual(added.guidance[0].applies_from_stage, "storyboard")
        self.assertEqual(self.saved[-1].guidance[0].id, added.guidance[0].id)
        self.assertEqual(self.run.stages[0].state, StageState.RUNNING)

    def test_guidance_rejects_when_no_model_stage_remains_or_run_is_terminal(self) -> None:
        self.run.stages[1] = self.run.stages[1].model_copy(update={"state": StageState.RUNNING})
        self.run.stages[2] = self.run.stages[2].model_copy(update={"state": StageState.COMPLETE})
        for index in range(3, len(self.run.stages)):
            stage = self.run.stages[index]
            self.run.stages[index] = stage.model_copy(update={"state": StageState.COMPLETE})
        with self.assertRaisesRegex(ValueError, "already started"):
            self.manager.add_guidance("run-1", "Change the picture.")
        self.run.state = StageState.COMPLETE
        with self.assertRaisesRegex(ValueError, "has ended"):
            self.manager.add_guidance("run-1", "Change the picture.")

    def test_future_model_stage_receives_guidance_and_space_instructions(self) -> None:
        now = datetime.now(timezone.utc)
        message = RunGuidanceMessage(
            id="direction-1", message="Use a close view of the folded map.",
            created_at=now, applies_from_stage="storyboard",
        )
        self.run.guidance = [message]
        self.run.spaces_snapshot = [RoutineSpace(
            id="desk", name="Desk stories", agent_instructions={"storyboard": "Include a visible paper edge."},
        )]
        self.run.stages[0] = StageRecord(id="script", state=StageState.COMPLETE, result={"narration": "A map unfolds."})
        video = fixture_video()
        client_instance = SimpleNamespace(config=SimpleNamespace(configured=True))
        calls: list[tuple[str, str, int]] = []

        def complete(system: str, user: str, *, max_tokens: int) -> str:
            calls.append((system, user, max_tokens))
            return json.dumps({"scenes": [{"narration": "A map unfolds.", "visual": "A paper map opens.", "duration_seconds": 8}]})

        client_instance.complete = complete
        with patch("app.workflow.ChatCompletionClient", return_value=client_instance):
            result, _artifacts = self.manager._run_stage("storyboard", "run-1", threading.Event())

        prompt_payload = json.loads(calls[0][1])
        self.assertEqual(prompt_payload["additional_user_guidance"], [message.message])
        self.assertEqual(prompt_payload["space_instructions"], [{"space": "Desk stories", "instructions": "Include a visible paper edge."}])
        self.assertEqual(result["guidance_ids"], [message.id])
        self.assertEqual(result["scenes"][0]["narration"], "A map unfolds.")
        self.assertEqual(self.run.stages[0].result["narration"], "A map unfolds.")

    def test_assistant_tasks_receive_role_instructions_and_only_eligible_later_guidance(self) -> None:
        self.run.agent_mode = "assistant"
        self.run.review_mode = "each_stage"
        instructions = {
            "script": "Explain the fold using one short sentence.",
            "storyboard": "Include a visible paper edge.",
            "visuals": "Place the paper map on a warm desk.",
        }
        self.run.spaces_snapshot = [RoutineSpace(
            id="desk", name="Desk stories", agent_instructions=instructions,
        ), RoutineSpace(id="unused", name="Unused", agent_instructions={"script": " "})]
        tasks: dict[str, AgentTaskRecord] = {}

        def save_run(_kind: str, value: WorkflowRun) -> None:
            self.run = value
            self.saved.append(value)

        self.manager.save_run = save_run
        self.manager.load_agent_task = tasks.get
        self.manager.save_agent_task = lambda _kind, task: tasks.__setitem__(task.id, task)
        outputs = {
            "script": "A map unfolds.",
            "storyboard": json.dumps({"scenes": [{"narration": "A map unfolds.", "visual": "A folded paper map.", "duration_seconds": 8}]}),
            "visuals": json.dumps({"visuals": ["A paper map on a warm desk."]}),
        }
        messages: list[RunGuidanceMessage] = []
        for index, stage in enumerate(("script", "storyboard", "visuals")):
            self.run.state = StageState.QUEUED
            self.manager._execute("run-1", threading.Event())
            task = self.manager.get_agent_task("run-1")
            self.assertIsNotNone(task)
            self.assertEqual(task.stage_id, stage)
            payload = json.loads(task.user)
            self.assertEqual(payload["space_instructions"], [{"space": "Desk stories", "instructions": instructions[stage]}])
            self.assertEqual(payload["additional_user_guidance"], [message.message for message in messages])
            eligible_ids = [message.id for message in messages]
            if index < 2:
                # A direction added during this waiting stage starts with
                # the next stage, and cannot rewrite the pending task.
                updated = self.manager.add_guidance("run-1", f"Direction after {stage}")
                messages = updated.guidance
                self.assertEqual(messages[-1].applies_from_stage, ("storyboard", "visuals")[index])
                self.assertEqual(self.manager.get_agent_task("run-1").user, task.user)
            tasks[task.id] = task.model_copy(update={"status": "submitted", "output": outputs[stage]})
            self.manager._execute("run-1", threading.Event())
            result = self.run.stages[index].result
            self.assertEqual(self.run.state, StageState.WAITING_REVIEW)
            self.assertEqual(result["guidance_ids"], eligible_ids)
            self.assertEqual(result["space_instruction_spaces"], ["Desk stories"])
            self.assertTrue(result["space_instructions_applied"])
        self.assertEqual(self.run.stages[0].result["narration"], "A map unfolds.")


if __name__ == "__main__":
    unittest.main()
