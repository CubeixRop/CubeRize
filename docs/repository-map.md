# CubeRize repository map

Maintained navigation for future runs. Built from read-only frontend and runtime
subagent reviews plus the tracked file inventory on 2026-12-12. Query Graphify
before following this map into raw source. File ownership is a starting point;
current code and actual tests establish behavior.

## Frontend and assets

| Paths | Responsibility |
| --- | --- |
| `index.html`, `src/main.tsx` | Vite HTML entry, React StrictMode root, bundled Inter fonts. |
| `src/App.tsx`, `App.css`, `Home.css` | Screen/modal state, bootstrap/polling, Home, videos/editor, styles, routine actions, inline model chooser and shared shell. No router or external state library. |
| `src/api.ts` | API contracts and JSON request wrapper. Analysis, guidance and appearance also have direct fetch call sites. |
| `src/DotBackground.tsx`, `DotBackground.css` | Decorative, input-transparent shared canvas; neutral theme bases, Home gallery boundary, pointer proximity, motion handling, idle redraw and routine fullscreen portal. |
| `src/AppSettings.tsx`, `AppSettings.css`, `appearanceSettings.ts` | Settings dialog; theme, font, gradient and motion; local cache plus durable preferences API across changing desktop ports. |
| `src/AgentConnectionPanel.tsx`, `AgentConnectionPanel.css`, `ModelChooser.css` | Provider connection/testing and model selection UI; distinct no-URL MCP path. |
| `src/RoutineSetup.tsx`, `RoutineSetup.css`, `routineTypes.ts`, `agentModes.ts` | Six-step setup, named spaces/instructions, idea queue/schedule, conservative provider modes. |
| `src/RoutineWorkspace.tsx`, `RoutineWorkspace.css` | Routine/space/agent selection, prompt submission, activity, saved-idea runs, zoom/fullscreen and inspector. |
| `src/RoutineOffice.tsx`, `officeRoomLabels.ts` | Decorative furnished SVG office and semantic clickable labels. Keep their coordinates consistent. |
| `src/DurationPicker.tsx` | Compact duration disclosure, exact seconds entry and validation; App owns the value. |
| `src/ComposerStylePicker.tsx`, `ComposerStylePicker.css`, `StyleTransfer.css` | Style selection and skill-file import/export presentation. App owns transfer actions. |
| `src/AnalysePage.tsx`, `AnalysePage.css` | References/Analyse tabs, bounded asset ingestion and inspection, draft skill creation. |
| `src/RunGuidance.tsx`, `RunGuidance.css`, `ExportPanel.tsx` | Upcoming-stage direction and completed-video export options. |
| `src/Icons.tsx`, `index.css`, `public/favicon.svg`, `public/icons.svg` | Lucide icon vocabulary, global tokens/fonts/themes, public SVG assets. |
| `src/assets/README.md`, `codex-mark.png`, `hero.png`, `react.svg`, `vite.svg` | Asset inventory and separate Codex attribution; last two are scaffold assets. |

## Backend and persistence

| Paths | Responsibility |
| --- | --- |
| `engine/src/main.rs`, `engine/src/workflow.rs`, `engine/src/media.rs` | Private JSON protocol, checkpoint planning, offline/weighted scene timing, bounded FFmpeg assembly and export, FFprobe verification and file QA. |
| `engine/Cargo.toml`, `engine/Cargo.lock`, `engine/README.md` | Native crate, pinned dependency tree, protocol and integration checks. |
| `server/app/engine.py` | Source/frozen executable resolution, protocol checks, filtered process environment, timeout and cancellation. |
| `server/app/__init__.py`, `main.py` | FastAPI composition, SQLite records, skills/styles, routine/run/video APIs, review/stop/rebuild/files. |
| `server/app/schemas.py` | Strict request and persisted-record contracts, snapshots, spaces/modes, handoffs and exports. |
| `server/app/workflow.py` | Background persisted production, six stages, approval/cancel, assistant tasks, guidance, immutable snapshots and completion ordering. |
| `server/app/agents.py` | Optional OpenAI-compatible/Anthropic clients, safe provider setup, model discovery and effort/thinking contracts. |
| `server/app/routine_scheduler.py` | App-open scheduling, timezone handling, bounded missed-run catch-up. |
| `server/app/media.py`, `narrate.ps1` | Pillow illustrations, Windows/eSpeak narration, native render invocation and output publication. |
| `server/app/exports.py` | Native export invocation, captions, bundles and output containment. |
| `server/app/analysis.py`, `analysis_api.py` | Bounded untrusted reference ingestion, metadata/three-frame inspection, optional vision, ownership/quota and safe remote fetching. |
| `server/app/appearance_api.py` | Strict, non-secret preferences persisted independently of the desktop origin. |
| `server/requirements.txt`, `server/README.md` | Source runtime dependencies and API startup. `httpx` is additionally needed for tests. |

## Assistant and Windows desktop

| Paths | Responsibility |
| --- | --- |
| `assistant/server.cjs` | Stdio MCP tools; structured results and canonical display identity. Keep stdout protocol-clean. |
| `assistant/ipc.cjs` | Private socket/descriptor lifecycle, bounded allowlisted requests, loopback API bridge. |
| `desktop/main.cjs` | Electron startup, sandboxed renderer, `--mcp`, native smoke with its own temporary profile, single instance and shutdown. |
| `desktop/window-shortcuts.cjs`, `window-shortcuts.test.cjs` | Window-scoped native edit, fullscreen and bounded zoom accelerators with no application menu; modifier and dispatch tests. |
| `desktop/backend.cjs`, `service.py` | Dynamic loopback service, filtered environment, frozen/Python fallback, health, IPC and child cleanup. |
| `desktop/package.cjs`, `runtime.cjs` | Temporary staging, Electron packaging, isolated hashed Python/PyInstaller build and bundled tools. Windows x64 is the packaged target. |
| `desktop/engine.cjs` | Locked native build/test entry point, Windows toolchain selection, binary and dependency license staging. |
| `desktop/build-requirements.in`, `runtime-requirements.txt` | Build input and hashed frozen-runtime dependency lock. |
| `desktop/build-media-tools.sh` | Reproducible media cross-build from verified source hashes. |
| `desktop/runtime-notices.py`, `RUNTIME-NOTICES.md`, `WINDOWS-README.txt`, `README.md` | License inventory, distribution obligations, shipped and developer instructions. |
| `desktop/runtime-smoke.cjs` | Isolated frozen-service UI/metadata/render/export acceptance; no development runtime fallback. |
| `desktop/native-editing-smoke.cjs`, `.github/workflows/native-editing.yml` | Disposable GitHub-hosted Windows acceptance against hash-verified release ZIPs: real Home text/history/clipboard results. The guard prevents using the shared local clipboard; the short-lived workflow token needs push access to download drafts. |

## Verification, documentation and configuration

| Paths | Responsibility |
| --- | --- |
| `server/tests/test_workflow.py` | Persistence, snapshots, workflow/review/assistant stages, ideas and scheduler integration. |
| `server/tests/test_engine.py` | Real Rust engine and FFmpeg integration, including timed scenes, cancellation and rebuild. |
| `test_agent_provider.py`, `test_agent_modes.py`, `test_run_guidance.py` in `server/tests/` | Provider safety/contracts, modes, per-role guidance and client display identity. |
| `test_portable_styles.py`, `test_routine_scheduler.py` in `server/tests/` | Creator/file-sharing/atomic import and schedule/timezone contracts. |
| `test_analysis.py`, `test_exports.py`, `test_appearance_preferences.py` in `server/tests/` | Reference limits/safety, actual media export when tools exist, preferences. |
| `desktop/backend.test.cjs`, `assistant/{ipc,server,packaged-mcp}.test.cjs` | Environment/launch/health, socket/MCP behavior and packaged executable. Packaged tests skip if no package exists. |
| `AGENTS.md`, `docs/maintenance-state.md`, this file | Persistent run instructions, current handoff and navigation. |
| `README.md`, `CHANGELOG.md`, `LICENSE` | Product contract/startup, release history and MIT application license. |
| `docs/development-plan.md`, `agent-modes.md`, `assistant-connection.md` | Design/architecture mapping, provider semantics and local MCP installation/handoffs. |
| `docs/release-validation-*.md`, `regression-review-*.md` | Revision-scoped verification and regression evidence summaries. Re-run relevant checks for new changes. |
| `.unslop-anything/` | Historical UI review visits and wiring inventory. |
| `graphify-out/` | Tracked graph, report, HTML and manifest. Query first; update after code changes. Wiki navigation is used if generated. |
| `package.json`, `package-lock.json`, `.oxlintrc.json`, `tsconfig*.json`, `vite.config.ts`, `.gitignore` | Version/scripts/dependencies, lint/types, API proxy, generated UI output and exclusions. |

Generated directories are not source: `node_modules/`, `artifacts/`, `release/`,
`server/app/static/`, and any `dist/`. Vite actually writes `server/app/static/`.
Private SQLite/media/reference/IPC data must stay out of source and release archives.

## User-visible contracts to preserve

Home creates short/long videos from a saved skill-backed style. Styles replace a
skill for future runs and share by importable file. Routines snapshot ordered
space instructions; schedules use saved ideas while the app is open. The office
reflects persisted work; selecting a room only inspects its agent. Settings owns
AI and appearance. Completed videos can be reviewed, fine-tuned and exported.

The renderer illustrates desk/document objects; it does not generate arbitrary
character animation. YouTube linking/publishing and a hosted style registry are
not implemented. The PDF's exact font and the precise characteristics of named
reference video styles remain unspecified. MCP model/effort settings are controlled
by the assistant host. Keep these limitations explicit when describing releases.
