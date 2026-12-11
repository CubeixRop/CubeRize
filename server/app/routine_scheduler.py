"""Local-app-open schedule tick and one-run catch-up selection for routines."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Callable, Iterable
from zoneinfo import ZoneInfo

from .schemas import Routine


@dataclass(frozen=True)
class DueRoutine:
    scheduled_on: date
    catch_up: bool
    count: int


def find_due(routine: Routine, now: datetime, *, grace: timedelta = timedelta(minutes=2)) -> DueRoutine | None:
    """Return the newest unhandled scheduled date; missed dates collapse to one catch-up."""
    schedule = routine.schedule
    if not schedule.enabled or schedule.source != "idea_list" or not schedule.days:
        return None
    local_now = now.astimezone(ZoneInfo(schedule.timezone))
    last_date = date.fromisoformat(routine.last_scheduled_on) if routine.last_scheduled_on else None
    local_clock = time.fromisoformat(schedule.local_time)
    # A 7-day window is enough to find the newest occurrence and collapse any backlog.
    for offset in range(8):
        candidate_date = local_now.date() - timedelta(days=offset)
        if candidate_date.weekday() not in schedule.days:
            continue
        if last_date is not None and candidate_date <= last_date:
            return None
        occurrence = datetime.combine(candidate_date, local_clock, tzinfo=local_now.tzinfo)
        if occurrence > local_now:
            continue
        missed = local_now - occurrence > grace
        return DueRoutine(scheduled_on=candidate_date, catch_up=missed, count=1 if missed else schedule.per_day)
    return None


class RoutineScheduler:
    """Polling worker; persistence and queueing stay in caller-provided callbacks."""

    def __init__(
        self,
        load_routines: Callable[[], Iterable[Routine]],
        run_due_routine: Callable[[Routine, DueRoutine], None],
        *,
        interval_seconds: float = 15,
        clock: Callable[[], datetime] = lambda: datetime.now().astimezone(),
    ) -> None:
        self.load_routines = load_routines
        self.run_due_routine = run_due_routine
        self.interval_seconds = interval_seconds
        self.clock = clock
        self._stop = __import__("threading").Event()
        self._thread = None

    def tick(self, now: datetime | None = None) -> int:
        current = now or self.clock()
        count = 0
        for routine in self.load_routines():
            due = find_due(routine, current)
            if due is not None:
                self.run_due_routine(routine, due)
                count += 1
        return count

    def start(self) -> None:
        from threading import Thread

        if self._thread and self._thread.is_alive():
            return
        self._stop.clear()

        def loop() -> None:
            while not self._stop.is_set():
                try:
                    self.tick()
                except Exception:
                    # One malformed or unavailable routine must not stop other schedules.
                    pass
                self._stop.wait(self.interval_seconds)

        self._thread = Thread(target=loop, name="cuberize-routines", daemon=True)
        self._thread.start()

    def close(self) -> None:
        self._stop.set()
        if self._thread and self._thread.is_alive():
            self._thread.join(timeout=2)
