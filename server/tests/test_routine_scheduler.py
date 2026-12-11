"""Schedule selection tests for local routine timing and bounded catch-up."""

from __future__ import annotations

import sys
import unittest
from datetime import date, datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.routine_scheduler import DueRoutine, RoutineScheduler, find_due  # noqa: E402
from app.schemas import Routine  # noqa: E402


def scheduled_routine(**updates) -> Routine:
    values = {
        "id": "routine",
        "owner_id": "local-user",
        "name": "Daily stories",
        "style_id": "style",
        "video_format": "short",
        "created_at": datetime(2026, 1, 1, tzinfo=timezone.utc),
        "updated_at": datetime(2026, 1, 1, tzinfo=timezone.utc),
        "schedule": {"enabled": True, "days": [0, 1, 2, 3, 4, 5, 6], "local_time": "09:00", "per_day": 3, "source": "idea_list", "timezone": "Asia/Riyadh"},
        "ideas": ["one", "two", "three"],
    }
    values.update(updates)
    return Routine(**values)


class RoutineSchedulerTests(unittest.TestCase):
    def test_due_uses_selected_local_timezone_and_normal_batch(self) -> None:
        routine = scheduled_routine()
        now = datetime(2026, 12, 10, 6, 1, tzinfo=ZoneInfo("UTC"))  # 09:01 in Riyadh
        due = find_due(routine, now)
        self.assertEqual(due, DueRoutine(scheduled_on=date(2026, 12, 10), catch_up=False, count=3))

    def test_missed_time_collapses_to_one_catchup(self) -> None:
        routine = scheduled_routine(schedule={"enabled": True, "days": [0, 1, 2, 3, 4, 5, 6], "local_time": "09:00", "per_day": 3, "source": "idea_list", "timezone": "Asia/Riyadh"})
        now = datetime(2026, 12, 10, 11, 0, tzinfo=ZoneInfo("Asia/Riyadh"))
        self.assertEqual(find_due(routine, now), DueRoutine(date(2026, 12, 10), True, 1))

    def test_backlog_uses_one_newest_catchup_then_will_not_repeat(self) -> None:
        routine = scheduled_routine(schedule={"enabled": True, "days": [0, 1, 2, 3, 4, 5, 6], "local_time": "09:00", "per_day": 2, "source": "idea_list", "timezone": "Asia/Riyadh"})
        now = datetime(2026, 12, 10, 11, 0, tzinfo=ZoneInfo("Asia/Riyadh"))
        due = find_due(routine, now)
        self.assertEqual(due.count, 1)
        claimed = routine.model_copy(update={"last_scheduled_on": due.scheduled_on.isoformat()})
        self.assertIsNone(find_due(claimed, now))

    def test_disabled_or_unsupported_source_does_not_run(self) -> None:
        self.assertIsNone(find_due(scheduled_routine(schedule={"enabled": False}), datetime.now(ZoneInfo("UTC"))))
        unsupported = scheduled_routine(schedule={"enabled": True, "days": [0], "source": "recordings_folder", "timezone": "UTC"})
        self.assertIsNone(find_due(unsupported, datetime.now(ZoneInfo("UTC"))))

    def test_scheduler_dispatches_each_due_routine_once_per_tick(self) -> None:
        routine = scheduled_routine()
        calls = []
        scheduler = RoutineScheduler(lambda: [routine], lambda current, due: calls.append((current.id, due)), clock=lambda: datetime(2026, 12, 10, 11, 0, tzinfo=ZoneInfo("Asia/Riyadh")))
        self.assertEqual(scheduler.tick(), 1)
        self.assertEqual(len(calls), 1)
        self.assertTrue(calls[0][1].catch_up)


if __name__ == "__main__":
    unittest.main()
