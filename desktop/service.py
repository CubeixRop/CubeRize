"""Frozen desktop entry point; always listen on this machine's loopback only."""

from __future__ import annotations

import argparse
import multiprocessing

import uvicorn

from app.main import app


def main() -> None:
    multiprocessing.freeze_support()
    parser = argparse.ArgumentParser(description="CubeRize private local service")
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535:
        parser.error("port must be between 1 and 65535")
    # Explicit implementations avoid auto-discovery of optional server plugins.
    uvicorn.run(app, host="127.0.0.1", port=args.port, loop="asyncio", http="h11",
                ws="none", access_log=False, log_config=None, log_level="warning")


if __name__ == "__main__":
    main()
