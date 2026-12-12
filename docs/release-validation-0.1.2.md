# CubeRize 0.1.2 validation

Validation date: 2026-12-12. This patch includes the agent office, macOS-inspired
glass UI, appearance/AI Settings, compact layouts, Codex identity, provider/model
effort controls, prompt-failure recovery and native shutdown fixes. The UI checks
below concern the current source. Windows packaging and final executable
acceptance were then checked separately against the rebuilt package.
The historical [0.1.1 validation](release-validation-0.1.1.md) and
[regression review](regression-review-0.1.1.md) retain their original scope.

## Routines office checks

The live review used headless installed Microsoft Edge, the current Vite frontend,
an isolated frozen backend, and a private temporary database. It inherited no
provider credentials. Positive workflow tests called the real API; one request
was deliberately interrupted to verify failure recovery. Production user data
was not used.

| Check | Observed result |
| --- | --- |
| Source TypeScript/Vite build and lint | Passed without lint warnings; room coordinates now have a separate module |
| Desktop 1440 × 1000 and initial minimum 1000 × 680 | Office fits after compact-scale correction; later Settings/package checks also cover 760 × 560 |
| Room, stage-path, and agent-list selection | All six agents show the matching saved instructions; all 18 selection controls have visible 2px keyboard focus and respond to Enter or Space |
| Routine selection and setup | Two routines selectable; New routine opens the wizard; edits to saved direction and agent instructions persist through the API |
| Zoom and fullscreen | Zoom bounds/reset and fullscreen entry/exit passed |
| New-prompt run | Creates an actual routine-linked workflow with the expected style/space snapshots; reaches script review with one completed and five queued stages |
| Saved-idea run | Starts a real routine run with the exact queued idea and advances its cursor from 0 to 1 |
| Failed prompt request | Retains the exact user input and shows a recoverable inline error after the App callback fix |
| Activity and navigation | Waiting/video counts match API records; video links open the actual editor; final waiting links expose video title and stage action, with the current run labeled “Awaiting approval” |
| Browser errors | None reported by the behavioral harness |

The behavioral harness recorded 14 successful checks, followed by the separate
successful saved-idea check. The final wording change was checked again in the
DOM with three real waiting-review records and clean final screenshots. These
checks verify this office interaction path; they do not certify the whole app.

The requested unslop-anything review, contextual detector findings, visual
limitations, and wiring accounting are recorded in
[the office UI visit](../.unslop-anything/visits/2026-12-11-2215-routines-office.md).
Its 21/24 score is reviewer judgment, not an accessibility certification.

The wiring checker retained 4/4 links, 14/14 fields, and 20/20 files, while matching
189/195 handler patterns and 6/7 raw IDs. The missing patterns correspond to the
authorized cards-to-office redesign, native routine selection, rewritten inline
callbacks, and a React-generated prompt ID still associated with its label.
The checker is not reported as clean; the corresponding actions were verified
in the live workflow instead.

## Evidence and limits

The local evidence folder is `../CubeRize-validation-v012/`. It contains
`audit-results.json`, `saved-idea-results.json`, `saved-idea-run.json`,
`prompt-failure.json`, `real-run.json`, `final-label-inspection.json`, final
desktop/compact DOM probes and screenshots, `wiring-check.txt`, and the
reproducible `audit-routines.cjs` harness. All browser, Vite, and backend processes
owned by that harness were stopped after the audit. The file named
`before-routines-1440.png` was captured after the new office landed and is not
an old-design baseline.

Much secondary text remains 9–10px to match the dense reference. Long titles
truncate deliberately in the narrow rail while retaining their full accessible
names and editor navigation. One contrast lead is an aria-hidden decorative
path arrow. Screen-reader output, actual browser zoom, high-contrast mode,
forced colors, and performance were not checked. A CSS 200% rendering inspection
preserved page width; it is not equivalent to browser zoom.

The initial office UI audit did not exercise a connected provider, full
render/export, automatic schedules or the native executable. The final checks
below provide separate evidence for the rebuilt package.

## Final Settings, identity and effort checks

- **72 backend tests** passed in isolated Python 3.12. After a final model-specific
  thinking correction, all **8 focused effort-contract tests** passed again.
- **26 source Settings checks** and **5 final Home checks** passed, with no
  JavaScript errors. Theme, gradient colors/intensity/off, fonts, animation
  preferences, restore defaults and reduced-motion behavior were exercised.
- **16 packaged Settings checks** passed against the frozen service and bundled
  frontend. Appearance saved through the UI survived a service restart on a new
  port and a fresh browser context without localStorage; API, controls and computed
  styles restored Tahoma, light theme, custom gradient and disabled animations.
- Home, Settings and Routines fit **760 × 560** and **1440 × 1000** in both themes
  without horizontal page overflow. The compact inspector remains scrollable;
  numbered tasks stay beside zoom/fullscreen. Removed account, hierarchy,
  provider and redundant local/offline labels remain absent.
- MCP identity checks prove Codex assignments receive the official mark, generic
  clients receive no mark, and local stages remain unbranded. Client identity is
  display provenance, never authorization. The mark has separate attribution.
- **4 effort UI persistence checks** use injected provider metadata with real
  routine saves; **8 contract tests** verify provider request options. Unknown
  models use Automatic. MCP preferences remain host-controlled. No external paid
  provider calls or provider credentials were used. A local fixture verifies AI
  connection/model discovery in Settings, including recoverable failure and key
  clearing.

The [Settings unslop visit](../.unslop-anything/visits/2026-12-11-2350-settings-appearance.md)
records the final wiring review: all 4 links, 14 fields, 6 IDs and 22 files remain;
195/199 handler patterns match. The differences correspond to authorized removal
or relocation of top-bar/provider controls, whose actions were exercised in the
UI. This is not a clean pattern-matching result or accessibility certification.
Transparent glass backgrounds leave some contrast cases unchecked by DOM probes.
The packaged layout audit uses headless Edge; native minimize/maximize controls
are not separately automated.

## Final Windows package checks

- `npm run desktop:package` passed. The resulting `CubeRize.exe` reports product
  version **0.1.2** and includes Electron, the frozen service, narration helper,
  FFmpeg/ffprobe, frontend assets, licenses, and matching media source metadata.
- `npm run desktop:test` passed **15/15** checks, including the packaged MCP path
  and a regression test for shutting down with an incomplete IPC client request.
- The actual executable's native-window smoke passed with only Windows system
  directories in PATH and an invalid external Python path. It started the real
  private service, loaded the UI and exited with code 0 in under four seconds.
- Native acceptance found that quitting before asynchronous IPC cleanup finished
  left the main process and service alive. The app now prevents quit until cleanup
  completes and exits explicitly; IPC shutdown also closes accepted sockets so
  incomplete client requests cannot stall app closure. The final native check
  requires the explicit UI marker and a successful process exit.
- The frozen-runtime smoke passed with no development runtimes in PATH: served
  frontend, available FFmpeg/ffprobe, Asia/Riyadh timezone, a completed MP4 render,
  and an audio/captions/shots export bundle.
- The actual `CubeRize.exe --mcp` path completed an **8-second 720 × 1280 Short**
  and a **65-second 1280 × 720 landscape video**. Each used three explicit
  assistant-output submissions, completed all six stages, contained H.264 video
  and AAC audio with Windows narration, and exported successfully. The acceptance
  harness supplied fixed authored outputs; this proves the handoff/render path,
  not the quality of an external model. No provider credentials were inherited.
- A fresh real Codex CLI host used the installed MCP registration and called
  `cuberize.status` without a base URL. It returned `status: ok`, local mode,
  FFmpeg/ffprobe and Windows speech capabilities. This used an isolated packaged
  backend exposed through the normal named-pipe bridge; no production database
  was opened. Replacing a running MCP executable closes an existing chat's
  transport, so that chat needs a host reconnection/restart after an update.
- The final ZIP has **908 entries**, all **12 required runtime/notice entries**,
  and no private database, environment, credential, or development-runtime paths
  matched by the archive inspector. Separate Python, Node, and FFmpeg are not
  required by the packaged app. The whole folder must be extracted together.
- All three corresponding-source tarballs match their recorded SHA-256 values.
  The media binaries are the same source-built tools validated for 0.1.1; this
  patch republishes their matching source/build materials alongside the new app.

Local package evidence is in `../CubeRize-validation-v012/`: `package-build.log`,
`desktop-tests.log`, `native-smoke.log`, `frozen-runtime-smoke.log`,
`frozen-runtime-report.json`, `mcp-narration-acceptance.log`,
`live-mcp-narrated-result.json`, and `archive-check.json`.
The final Settings checks are in `packaged-settings-results.json`, with compact
and desktop screenshots. `packaged-office-assets.json` verifies the served bundle
matches production JavaScript SHA-256
`4175aa582d481b3dd92d73d40b3de80934568d5ab5923847790fc14aefd0d149`.
`live-codex-host-result.txt` records the fresh-host connection acceptance.

Release assets:

| Asset | SHA-256 |
| --- | --- |
| `CubeRize-Windows-x64.zip` | `3d19b5afc912401276cd96fffc6a58c9548bcefc555168ce5f36039f32143f3a` |
| `CubeRize-media-sources-v0.1.2.tar.gz` | `3a172230d2dcefd204f3a9afe1f1f9d8e2d7d8d02670c1721f42979e46a76278` |

Publication is checked separately after upload against these exact asset hashes
and the source commit/tag. The published 0.1.1 tag and assets are preserved.
