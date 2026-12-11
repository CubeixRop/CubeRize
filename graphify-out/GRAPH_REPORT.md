# Graph Report - CubeRize  (2026-12-11)

## Corpus Check
- 41 files · ~32,258 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 10 file(s) not represented in the graph (top: .css 8, (none) 2)

## Summary
- 677 nodes · 1580 edges · 26 communities (19 shown, 7 thin omitted)
- Extraction: 90% EXTRACTED · 10% INFERRED · 0% AMBIGUOUS · INFERRED: 152 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `89541604`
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
- ModelChooser
- ChatCompletionClient
- api.ts
- CubeRize
- CubeRizeWorkflowTests
- CubeRize local video workflow
- FavoriteRecord

## God Nodes (most connected - your core abstractions)
1. `App()` - 46 edges
2. `APIModel` - 29 edges
3. `create_analysis_router()` - 28 edges
4. `_get()` - 28 edges
5. `WorkflowManager` - 25 edges
6. `_actor()` - 24 edges
7. `ProviderConfig` - 23 edges
8. `WorkflowRun` - 23 edges
9. `_save()` - 21 edges
10. `AgentProviderTests` - 21 edges

## Surprising Connections (you probably didn't know these)
- `build_analysis()` --uses--> `AgentProviderError`  [INFERRED]
  server/app/analysis.py → server/app/agents.py
- `AnalysisTests` --uses--> `ProviderConfig`  [INFERRED]
  server/tests/test_analysis.py → server/app/agents.py
- `WorkflowManager` --uses--> `ChatCompletionClient`  [INFERRED]
  server/app/workflow.py → server/app/agents.py
- `_recover_interrupted()` --uses--> `Video`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `lifespan()` --uses--> `RoutineScheduler`  [INFERRED]
  server/app/main.py → server/app/routine_scheduler.py

## Import Cycles
- None detected.

## Communities (26 total, 7 thin omitted)

### Community 0 - "App"
Cohesion: 0.08
Nodes (22): AgentPreview(), AgentProgress(), AgentSetupPage(), App(), EmptyState(), FormatCard(), Icon(), mapRun() (+14 more)

### Community 1 - "package.json"
Cohesion: 0.06
Nodes (39): dependencies, @fontsource/inter@^5.3.1, react@^19.3.1, react-dom@^19.3.1, devDependencies, electron@^44.11.6, @electron/packager@^20.3.1, oxlint@^1.94.0 (+31 more)

### Community 2 - "react"
Cohesion: 0.13
Nodes (7): react, ComposerStylePicker(), StyleOption, GuidanceMessage, Props, RunGuidance(), stageNames

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "backend.cjs"
Cohesion: 0.07
Nodes (26): availablePort(), backendEnvironment(), { createServer }, { existsSync, mkdirSync }, { join }, pythonCommand(), { spawn, spawnSync }, startBackend() (+18 more)

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "main.py"
Cohesion: 0.07
Nodes (75): _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), _connect(), create_routine() (+67 more)

### Community 7 - "WorkflowManager"
Cohesion: 0.07
Nodes (6): RoutineSpace, RunGuidanceMessage, _normalize_scenes(), WorkflowManager, fixture_video(), RunGuidanceTests

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.16
Nodes (6): DueRoutine, find_due(), RoutineScheduler, loop(), RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.06
Nodes (23): captions_srt(), create_export(), transcode(), safe_name(), srt_time(), _atempo(), capabilities(), _check_cancelled() (+15 more)

### Community 13 - "analysis.py"
Cohesion: 0.07
Nodes (25): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+17 more)

### Community 14 - "RoutineSetup.tsx"
Cohesion: 0.19
Nodes (14): RoutineSchedule, SetupStyle, steps, newRoutineSpace(), RoutineAgentId, routineAgents, routineDayNames, RoutineSetupValues (+6 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 17 - "RoutineSetup"
Cohesion: 0.43
Nodes (6): RoutineSetup(), changeStep(), submit(), updateInstructions(), updateSpace(), validate()

### Community 20 - "ChatCompletionClient"
Cohesion: 0.07
Nodes (16): active_config(), AgentProviderError, ChatCompletionClient, _NoRedirectHandler, provider_status(), ProviderConfig, set_session_config(), _capabilities() (+8 more)

### Community 21 - "api.ts"
Cohesion: 0.07
Nodes (36): Provider, api, ApiError, Bootstrap, ExportOptions, request(), ReviewMode, Routine (+28 more)

### Community 22 - "CubeRize"
Cohesion: 0.15
Nodes (11): Build an executable folder, Connect a GPT-compatible agent, CubeRize Desktop, Launch from source, Verify, CubeRize, Current scope, Design and scope notes (+3 more)

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `package.json`, `api.ts`, `RoutineSetup.tsx`, `AnalysePage.tsx`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.07563025210084033 - nodes in this community are weakly interconnected._
- **Why does `create_analysis_router()` connect `analysis.py` to `main.py`?**
  _High betweenness centrality (0.032) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `create_analysis_router()` (e.g. with `AnalysisAsset` and `AnalysisError`) actually correct?**
  _`create_analysis_router()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.06341463414634146 - nodes in this community are weakly interconnected._
- **Why does `WorkflowManager` connect `WorkflowManager` to `media.py`, `ChatCompletionClient`, `main.py`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._