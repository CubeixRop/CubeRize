# Graph Report - CubeRize  (2026-12-10)

## Corpus Check
- 20 files · ~16,785 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .css 2)

## Summary
- 377 nodes · 793 edges · 23 communities (18 shown, 5 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 74 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `243670cc`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- schemas.py
- compilerOptions
- _initialize
- compilerOptions
- _save
- _actor
- .oxlintrc.json
- main.py
- Video
- tsconfig.json
- media.py
- App.tsx
- ChatCompletionClient
- api.ts
- CubeRize
- CubeRizeWorkflowTests
- CubeRize local video workflow
- FavoriteRecord
- mapVideo
- AgentSetupPage

## God Nodes (most connected - your core abstractions)
1. `App()` - 39 edges
2. `_get()` - 22 edges
3. `_actor()` - 22 edges
4. `APIModel` - 22 edges
5. `_save()` - 19 edges
6. `compilerOptions` - 18 edges
7. `WorkflowManager` - 17 edges
8. `render_video()` - 16 edges
9. `CubeRizeWorkflowTests` - 16 edges
10. `compilerOptions` - 15 edges

## Surprising Connections (you probably didn't know these)
- `_visible_skill()` --uses--> `Skill`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `_initialize()` --uses--> `Visibility`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `_recover_interrupted()` --uses--> `StageState`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `_recover_interrupted()` --uses--> `WorkflowRun`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `lifespan()` --uses--> `WorkflowManager`  [INFERRED]
  server/app/main.py → server/app/workflow.py

## Import Cycles
- None detected.

## Communities (23 total, 5 thin omitted)

### Community 0 - "App"
Cohesion: 0.11
Nodes (13): AgentPreview(), AgentProgress(), AnalysePage(), App(), EmptyState(), Icon(), ModeTab(), NavButton() (+5 more)

### Community 1 - "package.json"
Cohesion: 0.08
Nodes (29): dependencies, react@^19.3.1, react-dom@^19.3.1, devDependencies, oxlint@^1.94.0, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+21 more)

### Community 2 - "schemas.py"
Cohesion: 0.14
Nodes (18): AgentHandoff, AgentStageInput, AgentStageOutput, APIModel, ExportRequest, HandoffAccepted, ReplaceStyleSkill, ReviewMode (+10 more)

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "_initialize"
Cohesion: 0.28
Nodes (3): _connect(), _db_path(), _initialize()

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "_save"
Cohesion: 0.30
Nodes (19): approve_run(), create_routine(), create_skill(), create_style(), create_video(), get_run(), _id(), _now() (+11 more)

### Community 7 - "_actor"
Cohesion: 0.29
Nodes (16): _actor(), _actor_style(), _all(), bootstrap(), _get(), list_routines(), list_runs(), list_skills() (+8 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "main.py"
Cohesion: 0.17
Nodes (7): _as_data(), _capabilities(), get_video_file(), get_video_thumbnail(), health(), _owned_video(), request_export()

### Community 10 - "Video"
Cohesion: 0.28
Nodes (6): _get_run(), _get_video(), lifespan(), _recover_interrupted(), update_video_scenes(), Video

### Community 12 - "media.py"
Cohesion: 0.07
Nodes (13): _atempo(), capabilities(), _check_cancelled(), _cube(), _font(), _lines(), _narrate(), render_video() (+5 more)

### Community 15 - "App.tsx"
Cohesion: 0.09
Nodes (21): AgentDefinition, AgentProviderStatus, agentRoles, Format, FormatCard(), mapRun(), mapSkill(), mapStyle() (+13 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.07
Nodes (8): AgentProviderError, ChatCompletionClient, provider_status(), ProviderConfig, Scene, _normalize_scenes(), WorkflowManager, AgentProviderTests

### Community 21 - "api.ts"
Cohesion: 0.12
Nodes (15): api, ApiError, Bootstrap, request(), ReviewMode, Routine, RunState, Scene (+7 more)

### Community 22 - "CubeRize"
Cohesion: 0.29
Nodes (6): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Run the full local app

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 41 - "mapVideo"
Cohesion: 0.67
Nodes (3): formatFromApi(), mapVideo(), statusFromApi()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `WorkflowManager` connect `ChatCompletionClient` to `main.py`, `Video`, `media.py`, `_save`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.11076923076923077 - nodes in this community are weakly interconnected._
- **Why does `CubeRizeWorkflowTests` connect `CubeRizeWorkflowTests` to `_initialize`, `ChatCompletionClient`, `media.py`?**
  _High betweenness centrality (0.039) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08143939393939394 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `App.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `schemas.py` be split into smaller, more focused modules?**
  _Cohesion score 0.14130434782608695 - nodes in this community are weakly interconnected._