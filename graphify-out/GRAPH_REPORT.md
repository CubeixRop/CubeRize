# Graph Report - CubeRize  (2026-12-12)

## Corpus Check
- 74 files · ~63,357 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 14 file(s) not represented in the graph (top: .css 11, (none) 2, .in 1)

## Summary
- 984 nodes · 2247 edges · 50 communities (39 shown, 11 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 209 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `9f7b8d1d`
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
- workflow.py
- main.py
- PortableStyleTests
- ipc.cjs
- ChatCompletionClient
- ApiError
- CHANGELOG.md
- App.tsx
- ipc.test.cjs
- server.cjs
- runtime.cjs
- CubeRizeWorkflowTests
- server.test.cjs
- CubeRize local video workflow
- service.py
- test_workflow.py
- build-media-tools.sh
- FavoriteRecord
- test_exports.py
- runtime-smoke.cjs
- _scene_image
- package.cjs
- release-validation-0.1.2.md
- CubeRize Desktop
- CubeRize development plan and design mapping
- CubeRize
- RunGuidance.tsx
- 0.1.1 — 2026-12-11
- CubeRize 0.1.1 validation
- CubeRize 0.1.2 validation
- Settings and desktop appearance review
- Connect CubeRize to an assistant
- assets/README.md

## God Nodes (most connected - your core abstractions)
1. `App()` - 55 edges
2. `WorkflowManager` - 36 edges
3. `APIModel` - 35 edges
4. `ProviderConfig` - 33 edges
5. `_get()` - 33 edges
6. `create_analysis_router()` - 28 edges
7. `CubeRizeWorkflowTests` - 28 edges
8. `ChatCompletionClient` - 26 edges
9. `_actor()` - 26 edges
10. `WorkflowRun` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Build an executable folder` --references--> `buildRuntime()`  [INFERRED]
  desktop/README.md → desktop/runtime.cjs
- `Assistant-authored video workflow` --references--> `list_videos()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `get_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `approve_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `stop_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py

## Import Cycles
- None detected.

## Communities (50 total, 11 thin omitted)

### Community 0 - "App"
Cohesion: 0.05
Nodes (22): AgentPreview(), AgentProgress(), AgentSetupPage(), App(), EmptyState(), FormatCard(), isUntouchedPreset(), mapRun() (+14 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (44): dependencies, @fontsource/inter@^5.3.1, lucide-react@1.90.0, @modelcontextprotocol/sdk@1.32.2, react@^19.3.1, react-dom@^19.3.1, zod@4.6.7, devDependencies (+36 more)

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "backend.cjs"
Cohesion: 0.12
Nodes (19): availablePort(), backendCommand(), { createIpcHost }, { createServer }, { existsSync, mkdirSync }, { join, delimiter }, pythonCommand(), { spawn, spawnSync } (+11 more)

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "Routine production office review"
Cohesion: 0.29
Nodes (7): Accepted reference choices, Evidence, Findings fixed during this review, Minor, Not checked, Routine production office review, Wiring preservation

### Community 7 - "WorkflowManager"
Cohesion: 0.06
Nodes (10): AgentMode, AgentTaskRecord, RoutineSpace, RunGuidanceMessage, agent_mode_for_stage(), _AgentTaskPending, _normalize_scenes(), WorkflowManager (+2 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "react"
Cohesion: 0.13
Nodes (15): @fontsource/inter, react, AgentConnectionPanel(), Provider, Appearance, defaultAppearance, readAppearance(), rgb() (+7 more)

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.16
Nodes (6): DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.18
Nodes (6): _atempo(), _check_cancelled(), _narrate(), render_video(), RenderCancelled, _run()

### Community 13 - "analysis.py"
Cohesion: 0.06
Nodes (32): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+24 more)

### Community 14 - "RoutineOffice.tsx"
Cohesion: 0.08
Nodes (45): agentModeControls(), automaticAgentMode, modeLabels, AgentMode, RoutineSchedule, officeRoomLabels, Block(), Desk() (+37 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 16 - "workflow.py"
Cohesion: 0.13
Nodes (4): main(), _read_json_object(), fixture_run(), fixture_video()

### Community 17 - "main.py"
Cohesion: 0.05
Nodes (89): Assistant-authored video workflow, _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), _capabilities() (+81 more)

### Community 19 - "ipc.cjs"
Cohesion: 0.13
Nodes (18): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+10 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.07
Nodes (18): active_config(), AgentProviderError, _anthropic_content(), ChatCompletionClient, model_controls(), _NoRedirectHandler, provider_status(), ProviderConfig (+10 more)

### Community 22 - "CHANGELOG.md"
Cohesion: 0.27
Nodes (3): CubeRize packaged runtime, Agent effort and thinking, CubeRize desktop glass treatment

### Community 23 - "App.tsx"
Cohesion: 0.07
Nodes (37): api, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, ReviewMode, Routine, RoutineInput (+29 more)

### Community 24 - "ipc.test.cjs"
Cohesion: 0.11
Nodes (14): assert, { createConnection }, { join }, { mkdtemp, rm }, test, { tmpdir }, assert, executable (+6 more)

### Community 25 - "server.cjs"
Cohesion: 0.22
Nodes (11): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+3 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.23
Nodes (10): backendEnvironment(), buildRuntime(), capture(), copyMediaTools(), { cp, mkdir, readFile, writeFile }, { createHash }, { existsSync }, { join, resolve, dirname, basename } (+2 more)

### Community 28 - "server.test.cjs"
Cohesion: 0.22
Nodes (6): assert, { join }, { mkdtemp, rm }, { spawn }, test, { tmpdir }

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 35 - "test_exports.py"
Cohesion: 0.22
Nodes (9): captions_srt(), create_export(), transcode(), safe_name(), srt_time(), ExportOptions, Scene, ExportTests (+1 more)

### Community 36 - "runtime-smoke.cjs"
Cohesion: 0.18
Nodes (9): createWindow(), openExternal(), requestedMcp, runningInElectron, assert, { existsSync }, { join, resolve, dirname, basename }, { mkdtemp, rm, mkdir, writeFile } (+1 more)

### Community 37 - "_scene_image"
Cohesion: 0.22
Nodes (5): _cube(), _font(), _lines(), _scene_image(), _shadow()

### Community 38 - "package.cjs"
Cohesion: 0.25
Nodes (7): build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir }

### Community 39 - "release-validation-0.1.2.md"
Cohesion: 0.29
Nodes (3): Empty-prompt routine compatibility, Regression review for 0.1.1, Separate defects corrected during release validation

### Community 40 - "CubeRize Desktop"
Cohesion: 0.29
Nodes (7): Appearance and window size, Build an executable folder, Connect Codex without a provider URL, CubeRize Desktop, Launch from source, Optional built-in provider agents, Verify

### Community 41 - "CubeRize development plan and design mapping"
Cohesion: 0.33
Nodes (6): Agent workflow, Core features and corresponding Figma screens or components, CubeRize development plan and design mapping, Implementation stages and dependencies, Open questions and assumptions that affect implementation, Proposed software architecture and major technical decisions

### Community 42 - "CubeRize"
Cohesion: 0.33
Nodes (6): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Run the full local app

### Community 43 - "RunGuidance.tsx"
Cohesion: 0.33
Nodes (4): GuidanceMessage, Props, RunGuidance(), stageNames

### Community 44 - "0.1.1 — 2026-12-11"
Cohesion: 0.40
Nodes (5): 0.1.1 — 2026-12-11, 0.1.2 — 2026-12-12, Changelog, Known scope limits, Windows package requirements

### Community 45 - "CubeRize 0.1.1 validation"
Cohesion: 0.40
Nodes (5): Application checks, CubeRize 0.1.1 validation, Packaged assistant render acceptance, Portable Windows runtime, Scope that remains unspecified

### Community 46 - "CubeRize 0.1.2 validation"
Cohesion: 0.40
Nodes (5): CubeRize 0.1.2 validation, Evidence and limits, Final Settings, identity and effort checks, Final Windows package checks, Routines office checks

### Community 47 - "Settings and desktop appearance review"
Cohesion: 0.40
Nodes (5): Explicit requests implemented, Fresh look and limits, Runtime evidence, Settings and desktop appearance review, Wiring accounting

### Community 48 - "Connect CubeRize to an assistant"
Cohesion: 0.67
Nodes (3): Connect CubeRize to an assistant, Local connection and provider settings, Register the local server

## Knowledge Gaps
- **1 isolated node(s):** `PKG_CONFIG_LIBDIR`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 378 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **11 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Connect CubeRize to an assistant` connect `Connect CubeRize to an assistant` to `main.py`, `CHANGELOG.md`?**
  _High betweenness centrality (0.443) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.05365402405180388 - nodes in this community are weakly interconnected._
- **Why does `Assistant-authored video workflow` connect `main.py` to `Connect CubeRize to an assistant`?**
  _High betweenness centrality (0.441) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `WorkflowManager` (e.g. with `lifespan()` and `ChatCompletionClient`) actually correct?**
  _`WorkflowManager` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.057004830917874394 - nodes in this community are weakly interconnected._