# Graph Report - CubeRize  (2026-12-10)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 201 nodes · 383 edges · 13 communities (10 shown, 3 thin omitted)
- Extraction: 92% EXTRACTED · 8% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.95)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Community 0
- Community 1
- Community 2
- Community 3
- Community 4
- Community 5
- Community 6
- Community 7
- Community 8
- Community 9
- Community 10
- Community 11

## God Nodes (most connected - your core abstractions)
1. `App()` - 26 edges
2. `APIModel` - 18 edges
3. `compilerOptions` - 18 edges
4. `_get()` - 17 edges
5. `_actor()` - 16 edges
6. `compilerOptions` - 15 edges
7. `start_run()` - 13 edges
8. `Icon()` - 13 edges
9. `record_handoff()` - 12 edges
10. `create_video()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `record_handoff()` --uses--> `AgentHandoff`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `request_export()` --uses--> `ExportRequest`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `replace_style_skill()` --uses--> `ReplaceStyleSkill`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `create_video()` --uses--> `Video`  [INFERRED]
  server/app/main.py → server/app/schemas.py
- `list_videos()` --uses--> `Video`  [INFERRED]
  server/app/main.py → server/app/schemas.py

## Import Cycles
- None detected.

## Communities (13 total, 3 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.08
Nodes (37): agentNames, AgentPreview(), AgentProgress(), AnalysePage(), App(), createRoutine(), saveNewStyle(), startProduction() (+29 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (29): dependencies, react@^19.3.1, react-dom@^19.3.1, devDependencies, oxlint@^1.94.0, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+21 more)

### Community 2 - "Community 2"
Cohesion: 0.14
Nodes (14): _actor(), _all(), _connect(), _db_path(), _get(), get_run(), health(), list_routines() (+6 more)

### Community 3 - "Community 3"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "Community 4"
Cohesion: 0.17
Nodes (8): AgentHandoff, AgentStageInput, AgentStageOutput, APIModel, ExportRequest, ReplaceStyleSkill, Video, WorkflowStart

### Community 5 - "Community 5"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.23
Nodes (10): create_routine(), create_style(), create_video(), _id(), _visible_style(), Routine, RoutineCreate, Style (+2 more)

### Community 7 - "Community 7"
Cohesion: 0.21
Nodes (10): create_skill(), _now(), record_handoff(), start_run(), stop_run(), HandoffAccepted, Skill, SkillCreate (+2 more)

### Community 8 - "Community 8"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 10 - "Community 10"
Cohesion: 0.50
Nodes (3): ReviewMode, VideoFormat, Visibility

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Community 1` to `Community 0`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Community 0` be split into smaller, more focused modules?**
  _Cohesion score 0.08478513356562137 - nodes in this community are weakly interconnected._
- **Why does `App()` connect `Community 0` to `Community 1`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.08143939393939394 - nodes in this community are weakly interconnected._
- **Should `Community 2` be split into smaller, more focused modules?**
  _Cohesion score 0.14285714285714285 - nodes in this community are weakly interconnected._
- **Should `Community 3` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._
- **Should `Community 5` be split into smaller, more focused modules?**
  _Cohesion score 0.11764705882352941 - nodes in this community are weakly interconnected._