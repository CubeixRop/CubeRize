# Graph Report - CubeRize  (2026-12-12)

## Corpus Check
- 81 files · ~66,294 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 15 file(s) not represented in the graph (top: .css 12, (none) 2, .in 1)

## Summary
- 1018 nodes · 2293 edges · 47 communities (38 shown, 9 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 217 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e7060771`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- react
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
- RoutineOffice.tsx
- main.py
- PortableStyleTests
- ipc.cjs
- ChatCompletionClient
- RoutineSetup
- README.md
- App.tsx
- ipc.test.cjs
- server.cjs
- runtime.cjs
- CubeRizeWorkflowTests
- server.test.cjs
- CubeRize local video workflow
- service.py
- CubeRize agent instructions
- build-media-tools.sh
- FavoriteRecord
- CubeRize repository map
- CubeRize 0.1.3 regression review
- 2026-12-12-1430-home.md
- release-validation-0.1.2.md
- CubeRize Desktop
- CubeRize
- RunGuidance.tsx
- 0.1.1 — 2026-12-11
- release-validation-0.1.1.md
- CubeRize 0.1.2 validation
- Settings and desktop appearance review
- assets/README.md

## God Nodes (most connected - your core abstractions)
1. `App()` - 52 edges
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

## Communities (47 total, 9 thin omitted)

### Community 0 - "App"
Cohesion: 0.06
Nodes (18): AgentProgress(), AgentSetupPage(), App(), EmptyState(), isUntouchedPreset(), mapRun(), mapSkill(), mapStyle() (+10 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, @fontsource/inter@^5.3.1, lucide-react@1.90.0, @modelcontextprotocol/sdk@1.32.2, react@^19.3.1, react-dom@^19.3.1, devDependencies, electron@^44.11.6 (+35 more)

### Community 2 - "react"
Cohesion: 0.12
Nodes (6): react, Provider, ComposerStylePicker(), StyleOption, DurationPicker(), icons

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
Cohesion: 0.29
Nodes (7): Accepted reference choices, Evidence, Findings fixed during this review, Minor, Not checked, Routine production office review, Wiring preservation

### Community 7 - "WorkflowManager"
Cohesion: 0.06
Nodes (15): AgentMode, AgentTaskRecord, RoutineSpace, RunGuidanceMessage, Scene, agent_mode_for_stage(), _AgentTaskPending, _normalize_scenes() (+7 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "react"
Cohesion: 0.21
Nodes (11): AgentConnectionPanel(), Appearance, defaultAppearance, readAppearance(), rgb(), uiFonts, useAppearance(), validatedAppearance() (+3 more)

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.18
Nodes (6): DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.05
Nodes (22): main(), captions_srt(), create_export(), transcode(), safe_name(), srt_time(), _atempo(), capabilities() (+14 more)

### Community 13 - "analysis.py"
Cohesion: 0.06
Nodes (32): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+24 more)

### Community 14 - "RoutineOffice.tsx"
Cohesion: 0.13
Nodes (22): agentModeControls(), automaticAgentMode, modeLabels, AgentMode, RoutineSchedule, WorkflowRun, officeRoomLabels, SetupStyle (+14 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 16 - "RoutineOffice.tsx"
Cohesion: 0.31
Nodes (16): Block(), Desk(), Edge(), Glass(), Monitor(), Plane(), Plant(), Point (+8 more)

### Community 17 - "main.py"
Cohesion: 0.05
Nodes (91): Assistant-authored video workflow, _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), _capabilities() (+83 more)

### Community 19 - "ipc.cjs"
Cohesion: 0.10
Nodes (24): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+16 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.07
Nodes (14): active_config(), AgentProviderError, _anthropic_content(), ChatCompletionClient, model_controls(), _NoRedirectHandler, provider_status(), ProviderConfig (+6 more)

### Community 21 - "RoutineSetup"
Cohesion: 0.33
Nodes (8): RoutineSetup(), changeStep(), submit(), updateInstructions(), updateMode(), updateSpace(), validate(), newRoutineSpace()

### Community 22 - "README.md"
Cohesion: 0.19
Nodes (7): Agent effort and thinking, Connect CubeRize to an assistant, Local connection and provider settings, Register the local server, Current maintenance handoff, CubeRize 0.1.3 validation, Practical limits

### Community 23 - "App.tsx"
Cohesion: 0.06
Nodes (38): api, ApiError, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, request(), ReviewMode (+30 more)

### Community 24 - "ipc.test.cjs"
Cohesion: 0.18
Nodes (8): assert, executable, { existsSync }, { join, resolve }, { mkdtemp, rm }, { spawn }, test, { tmpdir }

### Community 25 - "server.cjs"
Cohesion: 0.17
Nodes (13): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+5 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.13
Nodes (17): backendEnvironment(), build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir } (+9 more)

### Community 28 - "server.test.cjs"
Cohesion: 0.15
Nodes (10): assert, { join }, { mkdtemp, rm }, { spawn }, test, { tmpdir }, createWindow(), openExternal() (+2 more)

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 32 - "CubeRize agent instructions"
Cohesion: 0.25
Nodes (7): CubeRize agent instructions, Finish an update, Graphify, Product and data invariants, Read-only subagents, Start every run or update here, Verification and safe runtime use

### Community 35 - "CubeRize repository map"
Cohesion: 0.29
Nodes (6): Assistant and Windows desktop, Backend and persistence, CubeRize repository map, Frontend and assets, User-visible contracts to preserve, Verification, documentation and configuration

### Community 36 - "CubeRize 0.1.3 regression review"
Cohesion: 0.67
Nodes (3): CubeRize 0.1.3 regression review, Evidence and outcomes, Retained materials

### Community 39 - "release-validation-0.1.2.md"
Cohesion: 0.15
Nodes (9): Agent workflow, Core features and corresponding Figma screens or components, CubeRize development plan and design mapping, Implementation stages and dependencies, Open questions and assumptions that affect implementation, Proposed software architecture and major technical decisions, Empty-prompt routine compatibility, Regression review for 0.1.1 (+1 more)

### Community 40 - "CubeRize Desktop"
Cohesion: 0.29
Nodes (7): Appearance and window size, Build an executable folder, Connect Codex without a provider URL, CubeRize Desktop, Launch from source, Optional built-in provider agents, Verify

### Community 42 - "CubeRize"
Cohesion: 0.33
Nodes (6): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Run the full local app

### Community 43 - "RunGuidance.tsx"
Cohesion: 0.33
Nodes (4): GuidanceMessage, Props, RunGuidance(), stageNames

### Community 44 - "0.1.1 — 2026-12-11"
Cohesion: 0.33
Nodes (6): 0.1.1 — 2026-12-11, 0.1.2 — 2026-12-12, 0.1.3 — 2026-12-12, Changelog, Known scope limits, Windows package requirements

### Community 45 - "release-validation-0.1.1.md"
Cohesion: 0.20
Nodes (7): CubeRize packaged runtime, Application checks, CubeRize 0.1.1 validation, Packaged assistant render acceptance, Portable Windows runtime, Scope that remains unspecified, CubeRize desktop glass treatment

### Community 46 - "CubeRize 0.1.2 validation"
Cohesion: 0.40
Nodes (5): CubeRize 0.1.2 validation, Evidence and limits, Final Settings, identity and effort checks, Final Windows package checks, Routines office checks

### Community 47 - "Settings and desktop appearance review"
Cohesion: 0.40
Nodes (5): Explicit requests implemented, Fresh look and limits, Runtime evidence, Settings and desktop appearance review, Wiring accounting

## Knowledge Gaps
- **1 isolated node(s):** `PKG_CONFIG_LIBDIR`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 403 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Connect CubeRize to an assistant` connect `README.md` to `main.py`?**
  _High betweenness centrality (0.453) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.05758582502768549 - nodes in this community are weakly interconnected._
- **Why does `Assistant-authored video workflow` connect `main.py` to `README.md`?**
  _High betweenness centrality (0.448) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `WorkflowManager` (e.g. with `lifespan()` and `ChatCompletionClient`) actually correct?**
  _`WorkflowManager` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05858585858585859 - nodes in this community are weakly interconnected._