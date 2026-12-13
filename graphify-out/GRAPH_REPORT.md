# Graph Report - CubeRize  (2026-12-13)

## Corpus Check
- 85 files · ~69,297 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 13, (none) 2, .in 1)

## Summary
- 1039 nodes · 2322 edges · 59 communities (47 shown, 12 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 224 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `35f17491`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- ComposerStylePicker
- compilerOptions
- backend.cjs
- compilerOptions
- Routine production office review
- WorkflowManager
- .oxlintrc.json
- react
- test_routine_scheduler.py
- tsconfig.json
- media.py
- analysis.py
- RoutineOffice.tsx
- AnalysePage.tsx
- schemas.py
- _save
- PortableStyleTests
- ipc.cjs
- ChatCompletionClient
- main.py
- CubeRize 0.1.3 regression review
- App.tsx
- ipc.test.cjs
- server.cjs
- runtime.cjs
- CubeRizeWorkflowTests
- main.cjs
- CubeRize local video workflow
- service.py
- CubeRize agent instructions
- build-media-tools.sh
- FavoriteRecord
- CubeRize repository map
- _get
- 2026-12-12-1430-home.md
- CubeRize development plan and design mapping
- CHANGELOG.md
- CubeRize Desktop
- WorkflowRun
- CubeRize
- RunGuidance.tsx
- 0.1.1 — 2026-12-11
- CubeRize 0.1.1 validation
- README.md
- Settings and desktop appearance review
- Icon
- assets/README.md
- Connect CubeRize to an assistant
- _connect
- import_style
- DotBackground
- release-notes-0.1.4.md
- CubeRize 0.1.2 validation
- react
- CubeRize 0.1.3 validation

## God Nodes (most connected - your core abstractions)
1. `App()` - 53 edges
2. `WorkflowManager` - 36 edges
3. `APIModel` - 35 edges
4. `ProviderConfig` - 33 edges
5. `_get()` - 33 edges
6. `CubeRizeWorkflowTests` - 29 edges
7. `create_analysis_router()` - 28 edges
8. `ChatCompletionClient` - 26 edges
9. `_actor()` - 26 edges
10. `WorkflowRun` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Assistant-authored video workflow` --references--> `list_videos()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Build an executable folder` --references--> `buildRuntime()`  [INFERRED]
  desktop/README.md → desktop/runtime.cjs
- `Assistant-authored video workflow` --references--> `get_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `approve_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `stop_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py

## Import Cycles
- None detected.

## Communities (59 total, 12 thin omitted)

### Community 0 - "App"
Cohesion: 0.06
Nodes (12): AgentSetupPage(), App(), formatFromApi(), isUntouchedPreset(), mapRun(), mapSkill(), mapStyle(), mapVideo() (+4 more)

### Community 1 - "package.json"
Cohesion: 0.07
Nodes (33): devDependencies, electron@^44.11.6, @electron/packager@^20.3.1, oxlint@^1.94.0, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2 (+25 more)

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "backend.cjs"
Cohesion: 0.10
Nodes (24): availablePort(), backendCommand(), { createIpcHost }, { createServer }, { existsSync, mkdirSync }, { join, delimiter }, pythonCommand(), { spawn, spawnSync } (+16 more)

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "Routine production office review"
Cohesion: 0.25
Nodes (7): Accepted reference choices, Evidence, Findings fixed during this review, Minor, Not checked, Routine production office review, Wiring preservation

### Community 7 - "WorkflowManager"
Cohesion: 0.07
Nodes (15): AgentMode, AgentTaskRecord, RoutineSpace, RunGuidanceMessage, Scene, StageRecord, StageState, agent_mode_for_stage() (+7 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "react"
Cohesion: 0.18
Nodes (12): AgentConnectionPanel(), Provider, Appearance, defaultAppearance, readAppearance(), rgb(), uiFonts, useAppearance() (+4 more)

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.18
Nodes (6): DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.07
Nodes (21): main(), captions_srt(), create_export(), transcode(), safe_name(), srt_time(), _atempo(), _check_cancelled() (+13 more)

### Community 13 - "analysis.py"
Cohesion: 0.05
Nodes (33): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+25 more)

### Community 14 - "RoutineOffice.tsx"
Cohesion: 0.08
Nodes (46): agentModeControls(), automaticAgentMode, modeLabels, AgentMode, RoutineSchedule, WorkflowRun, officeRoomLabels, Block() (+38 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 16 - "schemas.py"
Cohesion: 0.09
Nodes (23): AgentHandoff, AgentOutputInput, AgentStageInput, AgentStageOutput, APIModel, ExportRequest, HandoffAccepted, PortableStyleDefinition (+15 more)

### Community 17 - "_save"
Cohesion: 0.17
Nodes (24): _actor_style(), create_routine(), create_skill(), create_style(), create_video(), _id(), _now(), patch_style() (+16 more)

### Community 19 - "ipc.cjs"
Cohesion: 0.10
Nodes (24): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+16 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.07
Nodes (11): AgentProviderError, _anthropic_content(), ChatCompletionClient, model_controls(), _NoRedirectHandler, ProviderConfig, test_agent_connection(), AgentConnection (+3 more)

### Community 21 - "main.py"
Cohesion: 0.17
Nodes (12): active_config(), provider_status(), set_session_config(), _as_data(), _capabilities(), connect_agent(), health(), list_agent_models() (+4 more)

### Community 22 - "CubeRize 0.1.3 regression review"
Cohesion: 0.67
Nodes (3): CubeRize 0.1.3 regression review, Evidence and outcomes, Retained materials

### Community 23 - "App.tsx"
Cohesion: 0.06
Nodes (35): api, ApiError, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, request(), ReviewMode (+27 more)

### Community 24 - "ipc.test.cjs"
Cohesion: 0.11
Nodes (14): assert, executable, { existsSync }, { join, resolve }, { mkdtemp, rm }, { spawn }, test, { tmpdir } (+6 more)

### Community 25 - "server.cjs"
Cohesion: 0.14
Nodes (15): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+7 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.13
Nodes (17): backendEnvironment(), build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir } (+9 more)

### Community 28 - "main.cjs"
Cohesion: 0.33
Nodes (4): createWindow(), openExternal(), requestedMcp, runningInElectron

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 32 - "CubeRize agent instructions"
Cohesion: 0.25
Nodes (7): CubeRize agent instructions, Finish an update, Graphify, Product and data invariants, Read-only subagents, Start every run or update here, Verification and safe runtime use

### Community 35 - "CubeRize repository map"
Cohesion: 0.29
Nodes (6): Assistant and Windows desktop, Backend and persistence, CubeRize repository map, Frontend and assets, User-visible contracts to preserve, Verification, documentation and configuration

### Community 36 - "_get"
Cohesion: 0.21
Nodes (18): _actor(), _all(), bootstrap(), _get(), get_agent_task(), get_export_file(), _get_video(), get_video_file() (+10 more)

### Community 38 - "CubeRize development plan and design mapping"
Cohesion: 0.33
Nodes (6): Agent workflow, Core features and corresponding Figma screens or components, CubeRize development plan and design mapping, Implementation stages and dependencies, Open questions and assumptions that affect implementation, Proposed software architecture and major technical decisions

### Community 39 - "CHANGELOG.md"
Cohesion: 0.20
Nodes (5): CubeRize packaged runtime, Empty-prompt routine compatibility, Regression review for 0.1.1, Separate defects corrected during release validation, CubeRize desktop glass treatment

### Community 40 - "CubeRize Desktop"
Cohesion: 0.29
Nodes (7): Appearance and window size, Build an executable folder, Connect Codex without a provider URL, CubeRize Desktop, Launch from source, Optional built-in provider agents, Verify

### Community 41 - "WorkflowRun"
Cohesion: 0.42
Nodes (10): Assistant-authored video workflow, approve_run(), get_run(), _get_run(), guide_run(), rebuild_video(), record_handoff(), stop_run() (+2 more)

### Community 42 - "CubeRize"
Cohesion: 0.33
Nodes (6): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Run the full local app

### Community 43 - "RunGuidance.tsx"
Cohesion: 0.33
Nodes (4): GuidanceMessage, Props, RunGuidance(), stageNames

### Community 44 - "0.1.1 — 2026-12-11"
Cohesion: 0.29
Nodes (7): 0.1.1 — 2026-12-11, 0.1.2 — 2026-12-12, 0.1.3 — 2026-12-12, 0.1.4 — 2026-12-13, Changelog, Known scope limits, Windows package requirements

### Community 45 - "CubeRize 0.1.1 validation"
Cohesion: 0.40
Nodes (5): Application checks, CubeRize 0.1.1 validation, Packaged assistant render acceptance, Portable Windows runtime, Scope that remains unspecified

### Community 46 - "README.md"
Cohesion: 0.18
Nodes (7): Agent effort and thinking, Current maintenance handoff, CubeRize v0.1.4 regression review, Evidence and coverage, Result, CubeRize 0.1.4 validation, Regression-hunt status

### Community 47 - "Settings and desktop appearance review"
Cohesion: 0.33
Nodes (5): Explicit requests implemented, Fresh look and limits, Runtime evidence, Settings and desktop appearance review, Wiring accounting

### Community 48 - "Icon"
Cohesion: 0.12
Nodes (10): AgentProgress(), EmptyState(), ModelChooser(), ModeTab(), NavButton(), ProductionFlow(), StyleCard(), VideoCard() (+2 more)

### Community 50 - "Connect CubeRize to an assistant"
Cohesion: 0.50
Nodes (3): Connect CubeRize to an assistant, Local connection and provider settings, Register the local server

### Community 51 - "_connect"
Cohesion: 0.24
Nodes (3): _connect(), _db_path(), _initialize()

### Community 52 - "import_style"
Cohesion: 0.20
Nodes (3): export_style(), import_style(), safe_validation_error()

### Community 53 - "DotBackground"
Cohesion: 0.46
Nodes (8): DotBackground(), draw(), invalidate(), leave(), move(), out(), resize(), visibility()

### Community 56 - "CubeRize 0.1.2 validation"
Cohesion: 0.40
Nodes (5): CubeRize 0.1.2 validation, Evidence and limits, Final Settings, identity and effort checks, Final Windows package checks, Routines office checks

### Community 57 - "react"
Cohesion: 0.15
Nodes (11): dependencies, @fontsource/inter@^5.3.1, lucide-react@1.90.0, react@^19.3.1, react-dom@^19.3.1, @fontsource/inter, lucide-react, react (+3 more)

### Community 58 - "CubeRize 0.1.3 validation"
Cohesion: 0.67
Nodes (3): CubeRize 0.1.3 validation, Final Home spacing and scrolling follow-up, Practical limits

## Knowledge Gaps
- **1 isolated node(s):** `PKG_CONFIG_LIBDIR`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 411 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Connect CubeRize to an assistant` connect `Connect CubeRize to an assistant` to `WorkflowRun`?**
  _High betweenness centrality (0.447) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06417112299465241 - nodes in this community are weakly interconnected._
- **Why does `Assistant-authored video workflow` connect `WorkflowRun` to `Connect CubeRize to an assistant`, `_get`?**
  _High betweenness centrality (0.447) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `WorkflowManager` (e.g. with `lifespan()` and `ChatCompletionClient`) actually correct?**
  _`WorkflowManager` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07394957983193277 - nodes in this community are weakly interconnected._