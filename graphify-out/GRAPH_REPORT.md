# Graph Report - CubeRize  (2026-12-10)

## Corpus Check
- 20 files · ~16,683 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 2, .css 2)

## Summary
- 375 nodes · 788 edges · 20 communities (15 shown, 5 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 73 edges (avg confidence: 0.93)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `529d6359`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- App
- package.json
- main.py
- compilerOptions
- _initialize
- compilerOptions
- .oxlintrc.json
- tsconfig.json
- media.py
- workflow.py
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
9. `CubeRizeWorkflowTests` - 15 edges
10. `compilerOptions` - 15 edges

## Surprising Connections (you probably didn't know these)
- `WorkflowManager` --uses--> `ChatCompletionClient`  [INFERRED]
  server/app/workflow.py → server/app/agents.py
- `_initialize()` --uses--> `Visibility`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `lifespan()` --uses--> `WorkflowManager`  [INFERRED]
  server/app/main.py → server/app/workflow.py
- `WorkflowManager` --uses--> `StageState`  [INFERRED]
  server/app/workflow.py → server/app/schemas.py
- `AgentProviderTests` --uses--> `CubeRizeWorkflowTests`  [INFERRED]
  server/tests/test_agent_provider.py → server/tests/test_workflow.py

## Import Cycles
- None detected.

## Communities (20 total, 5 thin omitted)

### Community 0 - "App"
Cohesion: 0.11
Nodes (13): AgentPreview(), AgentProgress(), AnalysePage(), App(), EmptyState(), Icon(), ModeTab(), NavButton() (+5 more)

### Community 1 - "package.json"
Cohesion: 0.08
Nodes (29): dependencies, react@^19.3.1, react-dom@^19.3.1, devDependencies, oxlint@^1.94.0, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+21 more)

### Community 2 - "main.py"
Cohesion: 0.08
Nodes (64): _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), create_routine(), create_skill() (+56 more)

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "_initialize"
Cohesion: 0.21
Nodes (5): _capabilities(), _connect(), _db_path(), health(), _initialize()

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 12 - "media.py"
Cohesion: 0.09
Nodes (12): _atempo(), capabilities(), _check_cancelled(), _cube(), _font(), _lines(), _narrate(), render_video() (+4 more)

### Community 14 - "workflow.py"
Cohesion: 0.10
Nodes (4): Scene, _normalize_scenes(), _read_json_object(), WorkflowManager

### Community 15 - "App.tsx"
Cohesion: 0.09
Nodes (21): AgentDefinition, AgentProviderStatus, agentRoles, Format, FormatCard(), mapRun(), mapSkill(), mapStyle() (+13 more)

### Community 20 - "ChatCompletionClient"
Cohesion: 0.13
Nodes (5): AgentProviderError, ChatCompletionClient, provider_status(), ProviderConfig, AgentProviderTests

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

- **Why does `WorkflowManager` connect `workflow.py` to `main.py`, `ChatCompletionClient`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.11076923076923077 - nodes in this community are weakly interconnected._
- **Why does `CubeRizeWorkflowTests` connect `CubeRizeWorkflowTests` to `_initialize`, `ChatCompletionClient`, `media.py`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.08143939393939394 - nodes in this community are weakly interconnected._
- **Why does `react` connect `package.json` to `App.tsx`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `main.py` be split into smaller, more focused modules?**
  _Cohesion score 0.08481532147742818 - nodes in this community are weakly interconnected._