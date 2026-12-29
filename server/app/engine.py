"""Bridge the loopback service to the private native production engine."""

from __future__ import annotations

import json
import os
import signal
import subprocess
import sys
import time
from functools import lru_cache
from pathlib import Path
from typing import Callable


class RenderCancelled(RuntimeError):
    """The caller stopped a job before its outputs were published."""


def executable() -> Path:
    name = "cuberize-engine.exe" if os.name == "nt" else "cuberize-engine"
    if getattr(sys, "frozen", False):
        return Path(sys.executable).parent / name
    return Path(__file__).resolve().parents[2] / "engine" / "target" / "release" / name


def tool_environment() -> dict[str, str]:
    # Providers live in this service. Child processes never need their settings.
    allowed = {
        "path", "systemroot", "windir", "temp", "tmp", "tmpdir", "home",
        "userprofile", "appdata", "localappdata", "lang", "lc_all", "lc_ctype",
        "programfiles", "programfiles(x86)", "comspec", "psmodulepath",
    }
    return {k: v for k, v in os.environ.items() if k.lower() in allowed}


def _terminate_tree(process: subprocess.Popen) -> None:
    if process.poll() is not None:
        return
    if os.name == "nt":
        system = Path(os.environ.get("SystemRoot", "C:/Windows")) / "System32"
        try:
            subprocess.run(
                [str(system / "taskkill.exe"), "/PID", str(process.pid), "/T", "/F"],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                env=tool_environment(), creationflags=subprocess.CREATE_NO_WINDOW, timeout=5,
            )
        except (OSError, subprocess.TimeoutExpired):
            pass  # Still terminate and reap the directly owned process below.
    else:
        try:
            os.killpg(process.pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
    if process.poll() is None:
        process.kill()
    process.wait(timeout=5)


def invoke(
    op: str, *, cwd: Path | None = None, cancelled: Callable[[], bool] | None = None,
    timeout: float = 15, **data: object,
) -> dict:
    if cancelled and cancelled():
        raise RenderCancelled("Rendering stopped")
    binary = executable()
    if not binary.is_file():
        raise RuntimeError("CubeRize engine is missing. Reinstall the complete app or run npm run engine:build from source.")
    request: bytes | None = json.dumps({"op": op, **data}, ensure_ascii=False, allow_nan=False).encode("utf-8")
    deadline = time.monotonic() + timeout
    with subprocess.Popen(
        [str(binary)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        env=tool_environment(), cwd=cwd, start_new_session=os.name != "nt",
        creationflags=subprocess.CREATE_NO_WINDOW if os.name == "nt" else 0,
    ) as process:
        try:
            while True:
                try:
                    output, _ = process.communicate(request, timeout=0.15 if cancelled else timeout)
                    break
                except subprocess.TimeoutExpired:
                    request = None
                    if cancelled and cancelled():
                        # Rust reaps its encoders before Python removes their workspace.
                        if cwd is not None:
                            (cwd / ".cancel").touch()
                        try:
                            process.communicate(timeout=3)
                        except subprocess.TimeoutExpired:
                            pass
                        raise RenderCancelled("Rendering stopped") from None
                    if time.monotonic() >= deadline:
                        raise TimeoutError("CubeRize engine timed out") from None
        finally:
            if process.poll() is None:
                _terminate_tree(process)
    if cancelled and cancelled():
        raise RenderCancelled("Rendering stopped")
    if process.returncode:
        raise RuntimeError(f"CubeRize engine exited unexpectedly ({process.returncode})")
    try:
        reply = json.loads(output)
    except (ValueError, UnicodeError):
        raise RuntimeError("Invalid response from CubeRize engine") from None
    if not isinstance(reply, dict) or reply.get("protocol") != 1 or reply.get("engine") != "rust":
        raise RuntimeError("Incompatible CubeRize engine. Rebuild or reinstall the complete app.")
    if reply.get("error"):
        raise RuntimeError(reply["error"])
    if not isinstance(reply.get("result"), dict):
        raise RuntimeError("CubeRize engine returned no result")
    if op == "info":
        return {"name": reply["engine"], "version": reply["version"], **reply["result"]}
    return reply["result"]


@lru_cache(maxsize=1)
def info() -> dict:
    return invoke("info")
