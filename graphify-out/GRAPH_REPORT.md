# Graph Report - CubeRize  (2026-12-11)

## Corpus Check
- 60 files · ~51,392 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: .css 9, (none) 2, .in 1)

## Summary
- 868 nodes · 1958 edges · 37 communities (28 shown, 9 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 190 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `24273560`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- react
- compilerOptions
- backend.cjs
- compilerOptions
- main.py
- WorkflowManager
- .oxlintrc.json
- AgentConnectionPanel
- test_routine_scheduler.py
- tsconfig.json
- media.py
- analysis.py
- RoutineSetup.tsx
- AnalysePage.tsx
- safe_validation_error
- RoutineSetup
- PortableStyleTests
- ipc.cjs
- ChatCompletionClient
- api.ts
- CHANGELOG.md
- App.tsx
- ipc.test.cjs
- server.cjs
- runtime.cjs
- CubeRizeWorkflowTests
- server.test.cjs
- CubeRize local video workflow
- service.py
- ModelChooser
- build-media-tools.sh
- FavoriteRecord
- CubeRize Desktop
- package.cjs

## God Nodes (most connected - your core abstractions)
1. `App()` - 55 edges
2. `APIModel` - 34 edges
3. `_get()` - 33 edges
4. `WorkflowManager` - 31 edges
5. `create_analysis_router()` - 28 edges
6. `CubeRizeWorkflowTests` - 27 edges
7. `_actor()` - 26 edges
8. `WorkflowRun` - 25 edges
9. `_save()` - 24 edges
10. `ProviderConfig` - 23 edges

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

## Communities (37 total, 9 thin omitted)

### Community 0 - "App"
Cohesion: 0.06
Nodes (12): AgentSetupPage(), App(), FormatCard(), isUntouchedPreset(), mapRun(), mapSkill(), mapStyle(), Modal() (+4 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (43): dependencies, @fontsource/inter@^5.3.1, @modelcontextprotocol/sdk@1.32.2, react@^19.3.1, react-dom@^19.3.1, zod@3.25.76, devDependencies, electron@^44.11.6 (+35 more)

### Community 2 - "react"
Cohesion: 0.13
Nodes (7): react, ComposerStylePicker(), StyleOption, GuidanceMessage, Props, RunGuidance(), stageNames

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "backend.cjs"
Cohesion: 0.12
Nodes (19): availablePort(), backendCommand(), { createIpcHost }, { createServer }, { existsSync, mkdirSync }, { join, delimiter }, pythonCommand(), { spawn, spawnSync } (+11 more)

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "main.py"
Cohesion: 0.07
Nodes (82): Assistant-authored video workflow, _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), create_routine() (+74 more)

### Community 7 - "WorkflowManager"
Cohesion: 0.06
Nodes (9): RoutineSpace, RunGuidanceMessage, StageRecord, _AgentTaskPending, _normalize_scenes(), WorkflowManager, fixture_run(), fixture_video() (+1 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.09
Nodes (7): main(), DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.08
Nodes (21): captions_srt(), create_export(), transcode(), safe_name(), srt_time(), _atempo(), capabilities(), _check_cancelled() (+13 more)

### Community 13 - "analysis.py"
Cohesion: 0.07
Nodes (26): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+18 more)

### Community 14 - "RoutineSetup.tsx"
Cohesion: 0.19
Nodes (14): RoutineSchedule, SetupStyle, steps, newRoutineSpace(), RoutineAgentId, routineAgents, routineDayNames, RoutineSetupValues (+6 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 17 - "RoutineSetup"
Cohesion: 0.43
Nodes (6): RoutineSetup(), changeStep(), submit(), updateInstructions(), updateSpace(), validate()

### Community 19 - "ipc.cjs"
Cohesion: 0.13
Nodes (18): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+10 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.08
Nodes (16): active_config(), AgentProviderError, ChatCompletionClient, _NoRedirectHandler, provider_status(), ProviderConfig, set_session_config(), _capabilities() (+8 more)

### Community 21 - "api.ts"
Cohesion: 0.08
Nodes (23): Provider, api, ApiError, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, request() (+15 more)

### Community 22 - "CHANGELOG.md"
Cohesion: 0.06
Nodes (29): 0.1.1 — 2026-12-11, Changelog, Known scope limits, Windows package requirements, CubeRize packaged runtime, Connect CubeRize to an assistant, Local connection and provider settings, Register the local server (+21 more)

### Community 23 - "App.tsx"
Cohesion: 0.09
Nodes (28): AgentDefinition, AgentPreview(), AgentProgress(), AgentProviderStatus, agentRoles, EmptyState(), Format, formatFromApi() (+20 more)

### Community 24 - "ipc.test.cjs"
Cohesion: 0.13
Nodes (11): assert, { join }, { mkdtemp, rm }, test, { tmpdir }, assert, executable, { existsSync } (+3 more)

### Community 25 - "server.cjs"
Cohesion: 0.22
Nodes (11): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+3 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.23
Nodes (10): backendEnvironment(), buildRuntime(), capture(), copyMediaTools(), { cp, mkdir, readFile, writeFile }, { createHash }, { existsSync }, { join, resolve, dirname, basename } (+2 more)

### Community 27 - "CubeRizeWorkflowTests"
Cohesion: 0.10
Nodes (5): _connect(), _db_path(), _initialize(), CubeRizeWorkflowTests, _fake_render()

### Community 28 - "server.test.cjs"
Cohesion: 0.15
Nodes (10): assert, { join }, { mkdtemp, rm }, { spawn }, test, { tmpdir }, createWindow(), openExternal() (+2 more)

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 35 - "CubeRize Desktop"
Cohesion: 0.33
Nodes (6): Build an executable folder, Connect Codex without a provider URL, CubeRize Desktop, Launch from source, Optional built-in provider agents, Verify

### Community 36 - "package.cjs"
Cohesion: 0.14
Nodes (12): build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir }, assert (+4 more)

## Knowledge Gaps
- **1 isolated node(s):** `PKG_CONFIG_LIBDIR`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 340 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Connect CubeRize to an assistant` connect `CHANGELOG.md` to `main.py`?**
  _High betweenness centrality (0.434) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06439393939393939 - nodes in this community are weakly interconnected._
- **Why does `Assistant-authored video workflow` connect `main.py` to `CHANGELOG.md`?**
  _High betweenness centrality (0.432) - this node is a cross-community bridge._
- **Are the 8 inferred relationships involving `WorkflowManager` (e.g. with `lifespan()` and `ChatCompletionClient`) actually correct?**
  _`WorkflowManager` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.05858585858585859 - nodes in this community are weakly interconnected._