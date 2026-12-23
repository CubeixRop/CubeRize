# Graph Report - CubeRize  (2026-12-23)

## Corpus Check
- 92 files · ~72,956 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 13, (none) 2, .in 1)

## Summary
- 1098 nodes · 2397 edges · 62 communities (48 shown, 14 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 227 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `1a3b7707`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- steps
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
- build_analysis
- RoutineOffice.tsx
- AnalysePage.tsx
- analysis.py
- main.py
- PortableStyleTests
- ipc.cjs
- ChatCompletionClient
- App.tsx
- CubeRize 0.1.3 regression review
- App.tsx
- packaged-mcp.test.cjs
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
- json
- 2026-12-12-1430-home.md
- CubeRize development plan and design mapping
- CHANGELOG.md
- appearance_api.py
- native-editing-smoke.cjs
- CubeRize
- react
- 0.1.1 — 2026-12-11
- CubeRize 0.1.1 validation
- README.md
- Settings and desktop appearance review
- create_analysis_router
- assets/README.md
- Connect CubeRize to an assistant
- analysis_api.py
- ComposerStylePicker
- DotBackground
- release-notes-0.1.4.md
- Regression review for 0.1.1
- CubeRize 0.1.2 validation
- Icon
- server.test.cjs
- CubeRize 0.1.3 validation
- regression-review-0.1.5.md
- release-notes-0.1.5.md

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
- `Current maintenance handoff` --references--> `get_run()`  [INFERRED]
  docs/maintenance-state.md → server/app/main.py
- `v0.1.5 changes and release acceptance` --references--> `get_run()`  [INFERRED]
  docs/regression-review-0.1.5.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `list_videos()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `get_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py
- `Assistant-authored video workflow` --references--> `approve_run()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py

## Import Cycles
- None detected.

## Communities (62 total, 14 thin omitted)

### Community 0 - "App"
Cohesion: 0.07
Nodes (9): AgentSetupPage(), App(), isUntouchedPreset(), mapRun(), mapSkill(), mapStyle(), Modal(), providerFromCapabilities() (+1 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, @fontsource/inter@^5.3.1, lucide-react@1.90.0, @modelcontextprotocol/sdk@1.32.2, react@^19.3.1, zod@4.6.7, devDependencies, electron@^44.11.6 (+35 more)

### Community 2 - "steps"
Cohesion: 0.07
Nodes (28): GH_TOKEN, RELEASE_VERSIONS, versions, jobs, native-editing, name, runs-on, steps (+20 more)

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
Nodes (6): AgentMode, agent_mode_for_stage(), _AgentTaskPending, _normalize_scenes(), WorkflowManager, save_run()

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "react"
Cohesion: 0.31
Nodes (9): Appearance, defaultAppearance, readAppearance(), rgb(), uiFonts, useAppearance(), validatedAppearance(), Provider (+1 more)

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.17
Nodes (6): DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.06
Nodes (22): captions_srt(), create_export(), transcode(), safe_name(), srt_time(), _atempo(), capabilities(), _check_cancelled() (+14 more)

### Community 13 - "build_analysis"
Cohesion: 0.20
Nodes (7): AnalysisAsset, AnalysisError, build_analysis(), inspect_video(), sample_frames(), validate_reference_set(), AnalysisTests

### Community 14 - "RoutineOffice.tsx"
Cohesion: 0.08
Nodes (46): agentModeControls(), automaticAgentMode, modeLabels, AgentMode, RoutineSchedule, WorkflowRun, officeRoomLabels, Block() (+38 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 16 - "analysis.py"
Cohesion: 0.15
Nodes (4): display_filename(), fetch_public_video(), _PinnedHTTPSConnection, _tool()

### Community 17 - "main.py"
Cohesion: 0.05
Nodes (89): Assistant-authored video workflow, _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), create_routine() (+81 more)

### Community 19 - "ipc.cjs"
Cohesion: 0.10
Nodes (24): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+16 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.06
Nodes (20): active_config(), AgentProviderError, _anthropic_content(), ChatCompletionClient, model_controls(), _NoRedirectHandler, provider_status(), ProviderConfig (+12 more)

### Community 21 - "App.tsx"
Cohesion: 0.10
Nodes (17): AgentDefinition, AgentProviderStatus, agentRoles, Format, formatFromApi(), legacyPresetIds, mapVideo(), reviewFromApi (+9 more)

### Community 22 - "CubeRize 0.1.3 regression review"
Cohesion: 0.67
Nodes (3): CubeRize 0.1.3 regression review, Evidence and outcomes, Retained materials

### Community 23 - "App.tsx"
Cohesion: 0.09
Nodes (21): api, ApiError, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, request(), ReviewMode (+13 more)

### Community 24 - "packaged-mcp.test.cjs"
Cohesion: 0.17
Nodes (9): assert, checkSession(), executable, { existsSync }, { join, resolve }, { mkdtemp, rm }, { spawn }, test (+1 more)

### Community 25 - "server.cjs"
Cohesion: 0.22
Nodes (11): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+3 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.09
Nodes (23): build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir }, Appearance and window size (+15 more)

### Community 27 - "CubeRizeWorkflowTests"
Cohesion: 0.10
Nodes (5): _connect(), _db_path(), _initialize(), CubeRizeWorkflowTests, _fake_render()

### Community 28 - "main.cjs"
Cohesion: 0.20
Nodes (8): createWindow(), openExternal(), requestedMcp, runningInElectron, handleWindowKey(), assert, probe(), test

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 32 - "CubeRize agent instructions"
Cohesion: 0.15
Nodes (9): CubeRize agent instructions, Finish an update, Graphify, Product and data invariants, Read-only subagents, Start every run or update here, Verification and safe runtime use, Agent effort and thinking (+1 more)

### Community 35 - "CubeRize repository map"
Cohesion: 0.29
Nodes (6): Assistant and Windows desktop, Backend and persistence, CubeRize repository map, Frontend and assets, User-visible contracts to preserve, Verification, documentation and configuration

### Community 38 - "CubeRize development plan and design mapping"
Cohesion: 0.33
Nodes (6): Agent workflow, Core features and corresponding Figma screens or components, CubeRize development plan and design mapping, Implementation stages and dependencies, Open questions and assumptions that affect implementation, Proposed software architecture and major technical decisions

### Community 40 - "appearance_api.py"
Cohesion: 0.14
Nodes (8): AppearancePreferences, AppearanceRecord, create_appearance_router(), read_appearance(), save_appearance(), get(), inspect(), save()

### Community 41 - "native-editing-smoke.cjs"
Cohesion: 0.18
Nodes (10): backendEnvironment(), asar, assert, check(), fs, net, os, path (+2 more)

### Community 42 - "CubeRize"
Cohesion: 0.33
Nodes (6): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Run the full local app

### Community 43 - "react"
Cohesion: 0.18
Nodes (7): react-dom@^19.3.1, react, react-dom, GuidanceMessage, Props, RunGuidance(), stageNames

### Community 44 - "0.1.1 — 2026-12-11"
Cohesion: 0.25
Nodes (8): 0.1.1 — 2026-12-11, 0.1.2 — 2026-12-12, 0.1.3 — 2026-12-12, 0.1.4 — 2026-12-13, 0.1.5 — 2026-12-23, Changelog, Known scope limits, Windows package requirements

### Community 45 - "CubeRize 0.1.1 validation"
Cohesion: 0.40
Nodes (5): Application checks, CubeRize 0.1.1 validation, Packaged assistant render acceptance, Portable Windows runtime, Scope that remains unspecified

### Community 46 - "README.md"
Cohesion: 0.29
Nodes (5): CubeRize v0.1.4 regression review, Evidence and coverage, Result, CubeRize 0.1.4 validation, Regression-hunt status

### Community 47 - "Settings and desktop appearance review"
Cohesion: 0.33
Nodes (5): Explicit requests implemented, Fresh look and limits, Runtime evidence, Settings and desktop appearance review, Wiring accounting

### Community 48 - "create_analysis_router"
Cohesion: 0.19
Nodes (11): create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota(), list_analyses(), list_assets(), owned_asset() (+3 more)

### Community 50 - "Connect CubeRize to an assistant"
Cohesion: 0.50
Nodes (3): Connect CubeRize to an assistant, Local connection and provider settings, Register the local server

### Community 53 - "DotBackground"
Cohesion: 0.46
Nodes (8): DotBackground(), draw(), invalidate(), leave(), move(), out(), resize(), visibility()

### Community 55 - "Regression review for 0.1.1"
Cohesion: 0.67
Nodes (3): Empty-prompt routine compatibility, Regression review for 0.1.1, Separate defects corrected during release validation

### Community 56 - "CubeRize 0.1.2 validation"
Cohesion: 0.40
Nodes (5): CubeRize 0.1.2 validation, Evidence and limits, Final Settings, identity and effort checks, Final Windows package checks, Routines office checks

### Community 57 - "Icon"
Cohesion: 0.10
Nodes (14): AgentConnectionPanel(), Provider, AgentProgress(), EmptyState(), ModelChooser(), ModeTab(), NavButton(), ProductionFlow() (+6 more)

### Community 58 - "server.test.cjs"
Cohesion: 0.22
Nodes (6): assert, { join }, { mkdtemp, rm }, { spawn }, test, { tmpdir }

### Community 59 - "CubeRize 0.1.3 validation"
Cohesion: 0.67
Nodes (3): CubeRize 0.1.3 validation, Final Home spacing and scrolling follow-up, Practical limits

### Community 60 - "regression-review-0.1.5.md"
Cohesion: 0.25
Nodes (6): CubeRize v0.1.5 regression review, Evidence and limitations, Result, v0.1.5 changes and release acceptance, CubeRize 0.1.5 validation, Dependency advisory assessment

## Knowledge Gaps
- **1 isolated node(s):** `PKG_CONFIG_LIBDIR`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 445 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `CubeRize Desktop` connect `runtime.cjs` to `CHANGELOG.md`?**
  _High betweenness centrality (0.430) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06881720430107527 - nodes in this community are weakly interconnected._
- **Why does `buildRuntime()` connect `runtime.cjs` to `native-editing-smoke.cjs`?**
  _High betweenness centrality (0.429) - this node is a cross-community bridge._
- **Are the 10 inferred relationships involving `WorkflowManager` (e.g. with `lifespan()` and `ChatCompletionClient`) actually correct?**
  _`WorkflowManager` has 10 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05858585858585859 - nodes in this community are weakly interconnected._