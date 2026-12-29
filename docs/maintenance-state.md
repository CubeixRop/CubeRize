# Current maintenance handoff

## v0.1.6 - Windows x64 release, 2026-12-29

- [Release](https://github.com/CubeixRop/CubeRize/releases/tag/v0.1.6) and [validation](release-validation-0.1.6.md). The Rust production engine is required; build from the root with `npm ci` and `npm run build`. The TypeScript UI uses the loopback Python service. See `engine/README.md` for the native contract.
- The versioned local package and assets are in `release/v0.1.6/`. Distribute the complete ZIP. Use the versioned corresponding sources with the matching FFmpeg binaries; keep the checksums, notices and earlier releases intact.
- 4 Rust, 78 backend and 19 desktop/MCP tests passed. Local records in `artifacts/release-016/`: `package.log`, `rust.log`, `backend.log`, `desktop.log`, `native.log`, `frozen.json`, `acceptance.json`, `artifacts.json`. The packaged short and long runs used scripted MCP handoffs and real narration. Hosted model compatibility and performance remain unmeasured.

## Native production engine — local development, 2026-12-29

Source is based on v0.1.5; the public release below predates the native engine.
Run `npm ci` and `npm run build` before starting the API. `npm run engine:build`
rebuilds Rust alone. See `engine/README.md` for prerequisites and protocol.
The service requires the engine on startup. The packaged service locates it
beside its executable. Keep the private server runtime and notices together.

Verification on Windows x64 (generated files ignored by Git):

- `artifacts/engine-validation/rust.log`, `backend.log`, `desktop.log`: Rust,
  Python integration and desktop/MCP suites passed. The Windows DB handle
  cleanup failure was addressed by closing connections after transactions.
  The local provider redirect test uses NO_PROXY for loopback.
- `release/rust-engine-verified/CubeRize-win32-x64/`: local developer build;
  native `--smoke-test` passed. `artifacts/runtime-smoke/report.json` verifies
  frozen startup, offline render and export with a system-only PATH.
- `artifacts/engine-validation/integration.json` and `letters.mp4`: packaged
  Python service against a local HTTP fixture, Rust timing and media pipeline,
  independent FFprobe checks and three vision JPEGs. Hosted models and other
  platforms were not exercised. No new public release was published.

## Previous release handoff

Updated 2026-12-23 for v0.1.5. Read `AGENTS.md`, `README.md`, this file and
`repository-map.md`; inspect Git status, HEAD and current package version before
continuing. Historical validation is revision-scoped.

- Public repository: https://github.com/CubeixRop/CubeRize. Version 0.1.5 is the
  current source/package version. Release artifacts are under `release/v0.1.5/`.
  The complete portable ZIP is required; `CubeRize.exe` alone needs adjacent
  support files. Preserve older releases and never overwrite a running folder.
- v0.1.5 adds explicit window-scoped editing accelerators without restoring the
  native menu, retains bounded zoom/F11, and gives each Electron MCP launcher a
  private temporary Chromium profile with GPU initialization disabled. A new
  parallel packaged-session test rejects cache creation/move errors.
- The prior menu-removal hypothesis is rejected for the tested Windows Home
  textarea: pinned v0.1.2 and v0.1.4 builds retain select-all, undo and redo;
  hosted published-package checks also retain copy/cut/paste. This is an
  evidenced exclusion, not a claim that v0.1.4 had a demonstrated editing bug.
- The frozen investigation covers all 37 paths in v0.1.2 `e706077` through
  v0.1.4 `ae3b77a`. One candidate was rejected; no regression was confirmed.
  Independent live replay was blocked by automatic host review. Read-only
  adjudication and coordinator-authored hosted execution remain distinct.
  See `regression-review-0.1.5.md` for exact coverage and evidence limits.
- Final generated regression reports are in the external campaign's
  `attempts/a011/reports/` (HTML, Markdown and JSON), with the sealed stage at
  `attempts/a011/report-stage.json`. Renderer exit 0 and inspection confirm
  matching counts and 29 existing evidence links. Earlier attempts remain
  retained; the final report uses frozen index/ledger inputs.
- Validation: lint/build passed; 74 backend and 19 desktop/MCP tests passed,
  including parallel executable sessions. Packaged Home 23 checks and
  Settings/office 16 checks passed. Native startup/drag/zoom/fullscreen, frozen
  service/media export, and narrated short/long six-stage MCP runs passed.
  Hosted run 51241422288 passed actual v0.1.5 clipboard/history acceptance
  against the uploaded ZIP. See `release-validation-0.1.5.md`.
- Local evidence is outside Git in `../CubeRize-validation-v015/` relative to the
  repository root; the sealed campaign is `../CubeRize-regression-v015-20261213/`.
  A transient non-JSON `get_run` error under concurrent validation is retained.
  It did not recur in two complete short/long acceptance runs; its root cause
  was not established. Do not turn that observation into a proven fix.
- Dependency audit retains two advisories: development-only plist in macOS
  packaging tools (high) and shipped Hono's unused Lambda adapter path (low).
  No reachable exposure was demonstrated in the reviewed Windows desktop
  entry paths; neither dependency was upgraded. See the validation document
  and external `dependency-audit.json` for exact versions and remaining debt.
- Home keeps the upper-middle two-card composer, compact style/format/duration
  toolbar, exact seconds input and scrollable gallery. Sidebar is a floating
  rounded card. The window drag region and native controls remain usable.
- Dark workspace is true black with restrained reactive dots above Made with
  CubeRize; light mode uses fine grey dots on off-white. Settings owns theme,
  gradient, font, animation and AI connection. The exact board font is unknown;
  bundled Inter is a default, not an exact identification.
- Saved skills appear as styles. Replacement affects future runs/routines;
  existing run/video snapshots stay unchanged. Sharing uses importable files.
  Imported styles become independent private copies.
- Supported stages are script, storyboard, visuals, audio, assembly and QA.
  The first three may use a provider or assistant MCP with no provider URL.
  Host-controlled effort remains a request. No YouTube publishing/account
  linking, hosted style registry or arbitrary character-animation generator
  is implemented.
- Root owns changes, builds, graph, Git and publication. Mapping/review workers
  stay read-only. Query Graphify before source exploration; refresh it after
  changes. Keep graph/report/HTML/manifest tracked. No credentials, production
  data or private IPC tokens belong in diagnostics, Git or release packages.

Remaining verification limits include physical keyboard routing, every control,
unlisted providers/models/platforms, forced colors, exhaustive accessibility and
performance. Test results do not prove absence of every possible regression.
