# CubeRize 0.1.1 validation

Validation date: 2026-12-11. This describes observed checks and their limits;
it is not a claim that every possible workflow is free of defects.

## Application checks

| Check | Observed result |
| --- | --- |
| Frontend TypeScript/Vite build and lint | Passed |
| Backend unit and integration suite | 60 tests passed against the exact frozen-runtime dependency lock in an isolated uv environment |
| Desktop lifecycle and assistant IPC/stdio suite | 13 tests passed, no skips |
| Packaged executable's hidden native-window smoke | Passed against the frozen service with only Windows System32 on PATH and an intentionally invalid external Python path |
| Frozen service and bundled media tools | Served the UI, resolved Asia/Riyadh timezone data, rendered MP4, and exported captions/audio/shots with only System32 on PATH |
| Portable style files | Nine focused tests cover independent installations, creator export, private imported copies, new IDs, validation limits, rollback, and preserved video snapshots |
| Assistant routine instructions | Focused test failed before the fix, then passed for all three persisted assistant stage requests, role instructions, and later-stage guidance |
| Glass UI | Make, Styles/import, routine workspace/setup inspected at 1440×1000 and 1000×680; all six setup labels fit, no page overflow or browser errors; wiring preserved |

The final independent suite commands were:

```powershell
# From server/; httpx is test-only and is not added to the frozen build environment.
uv run --isolated --no-project --python 3.12 --with-requirements ../desktop/runtime-requirements.txt --with httpx python -m unittest discover -s tests -q
# From the repository root.
npm run desktop:test
```

The backend rerun completed all 60 tests in 8.661 seconds. An earlier run during
the concurrent release build failed a local-provider redirect check and a
four-second workflow completion wait. Both checks passed an immediate focused
rerun, followed by the passing full suite. No application source changes were
made for those reruns; this evidence does not establish the initial failure's
precise cause. The desktop suite completed all 13 tests in 1.231 seconds.

A content-suppressed credential scan covered 84 text files in the tracked and
non-ignored publishable tree. It found no GitHub/OpenAI-style token patterns,
AWS access IDs, private-key markers, or sensitive credential filenames. The
generic credential-assignment heuristic identified test fixture assignments in
`server/tests/test_agent_provider.py` and `desktop/backend.test.cjs`; review
found test-only values used by credential-redaction checks. No matching literal
content was printed. This source scan does not substitute for inspecting the
final release archive.

The final Windows archive contains 904 entries, including the native executable,
frozen service, narration helper, both media tools, and runtime notices. Its
product version is 0.1.1; the archive inspection found no local database,
credential filename, development virtual environment, or Git directory.
A content-suppressed scan found no credential-shaped tokens. Its sole private-key
marker lead was the JOSE dependency's key-parser source, with no complete key
block; no secret value was printed.

The requested unslop-anything treatment and its limitations are recorded in
[the UI visit](../.unslop-anything/visits/2026-12-11-2134-desktop-glass.md).
Performance and numerical contrast were not measured. Light mode, assistive
technology, and an exhaustive 200% zoom audit were not checked.

## Portable Windows runtime

The Windows x64 release build includes Electron and Node.js,
the interface, a frozen Python service with its dependencies and timezone data,
and private FFmpeg/ffprobe executables. End users keep the complete application
folder together; Python, Node.js, and FFmpeg are build-machine requirements,
not installation prerequisites. Windows speech voices are optional
operating-system features. Source development retains its external Python and
FFmpeg setup.

The final portable package passed its native-window smoke and frozen-service
render checks with development runtimes excluded from PATH. FFmpeg's license,
binary provenance, build configuration, dependency license texts, and matching
source-archive manifest belong with the release; the corresponding source and
build materials are prepared alongside the binary download. See
[desktop setup](../desktop/README.md) and
[runtime notices](../desktop/RUNTIME-NOTICES.md).

## Packaged assistant render acceptance

The actual `CubeRize.exe --mcp` command connected through stdio and the private
IPC bridge to the frozen private Python service. The service used an isolated
database and media directory, with Python/Node/FFmpeg installations excluded from its PATH. No model provider endpoint or API key was configured.
An MCP client supplied explicit narration, storyboard JSON, and visual direction
through the same three handoffs used by a connected assistant. No model output
was fabricated as a provider response: this check validates the handoff and
production pipeline, not the creative quality of a model.

| Workload | Observed output |
| --- | --- |
| Short video | 8.023 seconds, 720 x 1280, H.264 video and AAC audio |
| Landscape video | 65.023 seconds, 1280 x 720, H.264 video and AAC audio |
| Stage completion | Script, storyboard, visuals, audio, assembly, and QA all completed for both runs |
| Export | Both export requests succeeded and returned nonempty downloadable bundles |

The strict System32-only check rendered both formats with the documented silent
fallback. An additional run added only the Windows PowerShell system directory
and verified `audio_mode: narration` for both formats. It caught the missing
frozen narration helper before the fix; the freshly rebuilt final package
repeated and passed both narrated workloads. The helper's presence is also
checked by `desktop/runtime-smoke.cjs`.

The bundled FFprobe inspected the real rendered files. The short video's thumbnail was
visually inspected and showed a paper document, desk, pencil, and paper object.
The current renderer illustrates document/desk scenes; it does not generate
arbitrary images or full character animation from a model.

## Scope that remains unspecified

The PDF board contains outlined Type 3 glyphs without a readable font-family
name, and the user does not know the font. Inter is bundled as an approximation;
an exact font match has not been verified. The characteristics of Zach D Films
and Rick Clips have not been specified, and the later instruction removes
preloaded styles. Users add their own skill styles instead.

YouTube account login/upload/publishing and a hosted shared style registry are
not implemented. The user chose importable style files without accounts or a
server; these provide explicit sharing between installations, with independent
editable copies rather than synchronized styles.
