# CubeRize native production engine

From the project root, use `npm run engine:build` to build the locked release
binary and `npm run engine:test` to test the Rust crate. `npm run build` builds
both the native binary and React/TypeScript. The source service expects
`engine/target/release/cuberize-engine` (`.exe` on Windows); packaged builds
only use the binary adjacent to `CubeRizeService.exe`. Rebuild after changing
Rust. The API checks the protocol and production order before recovering jobs.

## Contract

Each invocation reads one UTF-8 JSON object from stdin and returns one JSON
object on stdout. The response contains `protocol: 1`, `engine: "rust"`,
`version` and either `result` or `error`. There is no listener. Use
`{"op":"info"}` to inspect the binary. The engine receives no provider keys,
AI settings, database access or assistant descriptors from the service.

- `plan` accepts ordered stage IDs/states and `review`. It returns the next
  steps and successful stopping state for that segment. The host persists
  stage effects and may pause early for an MCP handoff. Replanning uses the
  completed prefix, including edited storyboards on rebuild.
- `offline` splits supplied narration. `storyboard` validates and weighs
  Python provider or assistant scenes. Both fit the requested duration.
- `render` consumes prepared, sequentially numbered PNGs and optional WAVs
  in a private working directory. Up to two concurrent encoders per job use
  a cumulative 24 fps clock. Segments carry PCM audio; FFmpeg copies H.264
  video and encodes AAC once during ordered assembly. Allow scratch disk for
  PCM (about 10 MiB per minute), images, speech, and staged video. FFprobe
  verifies codecs, dimensions and duration. The service only publishes
  successful renders. A `.cancel` file tells the engine to reap encoders.
- `qa` checks the final `video.mp4` on disk, including after review pauses.
  `export` copies or transcodes the MP4 and generates optional WAV and shot
  files. The service applies safe names, adds captions and packages bundles.

## Integration checks

Build first. From `server/`, with disposable data paths:

```powershell
$tempRoot = Join-Path $env:TEMP ("cuberize-check-" + [guid]::NewGuid())
$env:CUBERIZE_DB_PATH = Join-Path $tempRoot 'test.db'
$env:CUBERIZE_MEDIA_ROOT = Join-Path $tempRoot 'media'
$env:NO_PROXY = '127.0.0.1,localhost,::1'
uv run --isolated --no-project --python 3.12 --with-requirements ../desktop/runtime-requirements.txt --with httpx python -m unittest discover -s tests -v
```

`test_engine.py` exercises provider fixtures, real native encoding and probe
verification, rebuilding, and stop during encoding. `desktop/runtime-smoke.cjs`
checks the frozen service against a system-only PATH, including the bundled
engine, media tools, UI, offline render and export.
