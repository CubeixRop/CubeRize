# Graph Report - CubeRize  (2026-12-29)

## Corpus Check
- 101 files · ~77,601 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 16 file(s) not represented in the graph (top: .css 13, (none) 2, .in 1)

## Summary
- 1215 nodes · 2648 edges · 67 communities (49 shown, 18 thin omitted)
- Extraction: 91% EXTRACTED · 9% INFERRED · 0% AMBIGUOUS · INFERRED: 237 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a13bc043`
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
- analysis.py
- RoutineWorkspace.tsx
- AnalysePage.tsx
- media.rs
- main.py
- PortableStyleTests
- ipc.cjs
- ProviderConfig
- workflow.py
- CHANGELOG.md
- App.tsx
- packaged-mcp.test.cjs
- server.cjs
- runtime.cjs
- CubeRizeWorkflowTests
- main.cjs
- CubeRize local video workflow
- service.py
- README.md
- build-media-tools.sh
- FavoriteRecord
- README.md
- scripts
- 2026-12-12-1430-home.md
- release-validation-0.1.2.md
- release-validation-0.1.1.md
- package.cjs
- native-editing-smoke.cjs
- CubeRize
- RunGuidance.tsx
- Changelog
- dependencies
- CubeRize v0.1.4 regression review
- schemas.py
- vite
- assets/README.md
- test_run_guidance.py
- CubeRize Desktop
- ComposerStylePicker
- DotBackground
- release-notes-0.1.4.md
- Icon
- CubeRize 0.1.2 validation
- ModelChooser
- server.test.cjs
- CubeRize native production engine
- PortableStyleFile
- cuberize-engine
- release-notes-0.1.5.md
- appearance_api.py
- CubeRize development plan and design mapping
- CubeRize 0.1.1 validation

## God Nodes (most connected - your core abstractions)
1. `App()` - 53 edges
2. `ProviderConfig` - 36 edges
3. `WorkflowManager` - 36 edges
4. `APIModel` - 35 edges
5. `_get()` - 33 edges
6. `CubeRizeWorkflowTests` - 29 edges
7. `create_analysis_router()` - 28 edges
8. `ChatCompletionClient` - 26 edges
9. `_actor()` - 26 edges
10. `WorkflowRun` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Previous release handoff` --references--> `get_run()`  [INFERRED]
  docs/maintenance-state.md → server/app/main.py
- `v0.1.5 changes and release acceptance` --references--> `get_run()`  [INFERRED]
  docs/regression-review-0.1.5.md → server/app/main.py
- `Contract` --references--> `result()`  [INFERRED]
  engine/README.md → assistant/server.cjs
- `Build an executable folder` --references--> `buildRuntime()`  [INFERRED]
  desktop/README.md → desktop/runtime.cjs
- `Assistant-authored video workflow` --references--> `list_videos()`  [INFERRED]
  docs/assistant-connection.md → server/app/main.py

## Import Cycles
- None detected.

## Communities (67 total, 18 thin omitted)

### Community 0 - "App"
Cohesion: 0.06
Nodes (12): AgentSetupPage(), App(), formatFromApi(), isUntouchedPreset(), mapRun(), mapSkill(), mapStyle(), mapVideo() (+4 more)

### Community 1 - "package.json"
Cohesion: 0.13
Nodes (20): devDependencies, electron@^44.11.6, @electron/packager@^20.3.1, oxlint@^1.94.0, @types/node@^26.6.6, @types/react@^19.3.0, @types/react-dom@^19.3.0, typescript@~7.0.2 (+12 more)

### Community 2 - "steps"
Cohesion: 0.07
Nodes (28): GH_TOKEN, RELEASE_VERSIONS, versions, jobs, native-editing, name, runs-on, steps (+20 more)

### Community 3 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowArbitraryExtensions, allowImportingTsExtensions, erasableSyntaxOnly, jsx, lib, module, moduleDetection (+11 more)

### Community 4 - "backend.cjs"
Cohesion: 0.13
Nodes (19): availablePort(), backendCommand(), { createIpcHost }, { createServer }, { existsSync, mkdirSync }, { join, delimiter }, pythonCommand(), { spawn, spawnSync } (+11 more)

### Community 5 - "compilerOptions"
Cohesion: 0.12
Nodes (16): compilerOptions, allowImportingTsExtensions, erasableSyntaxOnly, lib, module, moduleDetection, noEmit, noFallthroughCasesInSwitch (+8 more)

### Community 6 - "Routine production office review"
Cohesion: 0.29
Nodes (7): Accepted reference choices, Evidence, Findings fixed during this review, Minor, Not checked, Routine production office review, Wiring preservation

### Community 7 - "WorkflowManager"
Cohesion: 0.14
Nodes (3): AgentTaskRecord, WorkflowManager, save_run()

### Community 8 - ".oxlintrc.json"
Cohesion: 0.33
Nodes (5): plugins, rules, react/only-export-components, react/rules-of-hooks, $schema

### Community 9 - "react"
Cohesion: 0.21
Nodes (11): AgentConnectionPanel(), Appearance, defaultAppearance, readAppearance(), rgb(), uiFonts, useAppearance(), validatedAppearance() (+3 more)

### Community 10 - "test_routine_scheduler.py"
Cohesion: 0.17
Nodes (7): DueRoutine, find_due(), RoutineScheduler, loop(), Routine, RoutineSchedulerTests, scheduled_routine()

### Community 12 - "media.py"
Cohesion: 0.06
Nodes (20): main(), executable(), info(), invoke(), RenderCancelled, _terminate_tree(), tool_environment(), capabilities() (+12 more)

### Community 13 - "analysis.py"
Cohesion: 0.06
Nodes (30): AnalysisAsset, AnalysisError, AnalysisRequest, create_analysis_router(), analyze(), asset_frame(), asset_thumbnail(), available_quota() (+22 more)

### Community 14 - "RoutineWorkspace.tsx"
Cohesion: 0.08
Nodes (46): agentModeControls(), automaticAgentMode, modeLabels, AgentMode, RoutineSchedule, WorkflowRun, officeRoomLabels, Block() (+38 more)

### Community 15 - "AnalysePage.tsx"
Cohesion: 0.33
Nodes (8): AnalysePage(), Analysis, AnalysisCanvas(), Asset, formatBytes(), formatDuration(), Props, request()

### Community 16 - "media.rs"
Cohesion: 0.05
Nodes (50): execute(), main(), PROTOCOL, Request, Export, Info, Offline, Plan (+42 more)

### Community 17 - "main.py"
Cohesion: 0.07
Nodes (65): Assistant-authored video workflow, _actor(), _actor_style(), _all(), approve_run(), _as_data(), bootstrap(), _capabilities() (+57 more)

### Community 19 - "ipc.cjs"
Cohesion: 0.10
Nodes (24): { chmod, lstat, mkdir, readFile, rename, rm, writeFile }, cleanId(), constantTimeTokenMatch(), { createHash, randomBytes, timingSafeEqual, randomUUID }, createIpcHost(), handleConnection(), { createServer, createConnection }, descriptorFor() (+16 more)

### Community 20 - "ProviderConfig"
Cohesion: 0.06
Nodes (21): active_config(), AgentProviderError, _anthropic_content(), ChatCompletionClient, model_controls(), _NoRedirectHandler, provider_status(), ProviderConfig (+13 more)

### Community 21 - "workflow.py"
Cohesion: 0.17
Nodes (10): captions_srt(), create_export(), safe_name(), srt_time(), ExportOptions, Scene, Video, _read_json_object() (+2 more)

### Community 22 - "CHANGELOG.md"
Cohesion: 0.13
Nodes (12): CubeRize 0.1.3 regression review, Evidence and outcomes, Retained materials, CubeRize v0.1.5 regression review, Evidence and limitations, Result, v0.1.5 changes and release acceptance, CubeRize 0.1.3 validation (+4 more)

### Community 23 - "App.tsx"
Cohesion: 0.06
Nodes (35): api, ApiError, Bootstrap, ExportOptions, PORTABLE_STYLE_MAX_BYTES, PortableStyleFile, request(), ReviewMode (+27 more)

### Community 24 - "packaged-mcp.test.cjs"
Cohesion: 0.18
Nodes (9): assert, checkSession(), executable, { existsSync }, { join, resolve }, { mkdtemp, rm }, { spawn }, test (+1 more)

### Community 25 - "server.cjs"
Cohesion: 0.20
Nodes (12): createIpcClient(), createServer(), failure(), { homedir }, { join }, main(), { McpServer }, result() (+4 more)

### Community 26 - "runtime.cjs"
Cohesion: 0.13
Nodes (18): binary, cargo(), { cp, mkdir, readdir, writeFile }, { execFileSync }, { existsSync }, { join, resolve, dirname }, packageEngine(), root (+10 more)

### Community 28 - "main.cjs"
Cohesion: 0.22
Nodes (8): createWindow(), openExternal(), requestedMcp, runningInElectron, handleWindowKey(), assert, probe(), test

### Community 29 - "CubeRize local video workflow"
Cohesion: 0.40
Nodes (4): CubeRize local video workflow, Model-backed agents, Run locally, Workflow and boundaries

### Community 32 - "README.md"
Cohesion: 0.25
Nodes (7): CubeRize agent instructions, Finish an update, Graphify, Product and data invariants, Read-only subagents, Start every run or update here, Verification and safe runtime use

### Community 35 - "README.md"
Cohesion: 0.12
Nodes (13): Agent effort and thinking, Current maintenance handoff, Native production engine — local development, 2026-12-29, Previous release handoff, v0.1.6 - Windows x64 release, 2026-12-29, CubeRize 0.1.6 validation, SHA-256, Assistant and Windows desktop (+5 more)

### Community 36 - "scripts"
Cohesion: 0.18
Nodes (11): scripts, build, desktop, desktop:package, desktop:smoke, desktop:test, dev, engine:build (+3 more)

### Community 38 - "release-validation-0.1.2.md"
Cohesion: 0.17
Nodes (8): Empty-prompt routine compatibility, Regression review for 0.1.1, Separate defects corrected during release validation, Explicit requests implemented, Fresh look and limits, Runtime evidence, Settings and desktop appearance review, Wiring accounting

### Community 39 - "release-validation-0.1.1.md"
Cohesion: 0.22
Nodes (5): CubeRize packaged runtime, Connect CubeRize to an assistant, Local connection and provider settings, Register the local server, CubeRize desktop glass treatment

### Community 40 - "package.cjs"
Cohesion: 0.14
Nodes (12): build(), copyRuntimeDependencies(), { join, resolve, sep, basename, dirname }, { mkdtemp, cp, writeFile, rm, mkdir }, { packager }, { readFile }, { tmpdir }, assert (+4 more)

### Community 41 - "native-editing-smoke.cjs"
Cohesion: 0.18
Nodes (10): backendEnvironment(), asar, assert, check(), fs, net, os, path (+2 more)

### Community 42 - "CubeRize"
Cohesion: 0.29
Nodes (7): CubeRize, Current scope, Design and scope notes, GitHub and secrets, License, Production engine, Run the full local app

### Community 43 - "RunGuidance.tsx"
Cohesion: 0.33
Nodes (4): GuidanceMessage, Props, RunGuidance(), stageNames

### Community 44 - "Changelog"
Cohesion: 0.22
Nodes (9): 0.1.1 — 2026-12-11, 0.1.2 — 2026-12-12, 0.1.3 — 2026-12-12, 0.1.4 — 2026-12-13, 0.1.5 — 2026-12-23, 0.1.6 - 2026-12-29, Changelog, Known scope limits (+1 more)

### Community 45 - "dependencies"
Cohesion: 0.20
Nodes (10): dependencies, @fontsource/inter@^5.3.1, lucide-react@1.90.0, @modelcontextprotocol/sdk@1.32.2, react@^19.3.1, zod@4.6.7, @fontsource/inter, lucide-react (+2 more)

### Community 46 - "CubeRize v0.1.4 regression review"
Cohesion: 0.29
Nodes (5): CubeRize v0.1.4 regression review, Evidence and coverage, Result, CubeRize 0.1.4 validation, Regression-hunt status

### Community 47 - "schemas.py"
Cohesion: 0.13
Nodes (20): AgentHandoff, AgentOutputInput, AgentStageInput, AgentStageOutput, APIModel, ExportRequest, HandoffAccepted, PortableStyleDefinition (+12 more)

### Community 48 - "vite"
Cohesion: 0.40
Nodes (4): vite@^8.4.0, @vitejs/plugin-react@^6.3.0, vite, @vitejs/plugin-react

### Community 50 - "test_run_guidance.py"
Cohesion: 0.17
Nodes (6): RoutineSpace, RunGuidanceMessage, StageRecord, fixture_run(), fixture_video(), RunGuidanceTests

### Community 51 - "CubeRize Desktop"
Cohesion: 0.29
Nodes (7): Appearance and window size, Build an executable folder, Connect Codex without a provider URL, CubeRize Desktop, Launch from source, Optional built-in provider agents, Verify

### Community 53 - "DotBackground"
Cohesion: 0.23
Nodes (10): react-dom@^19.3.1, react-dom, DotBackground(), draw(), invalidate(), leave(), move(), out() (+2 more)

### Community 55 - "Icon"
Cohesion: 0.13
Nodes (13): react, Provider, AgentProgress(), EmptyState(), ModeTab(), NavButton(), ProductionFlow(), StyleCard() (+5 more)

### Community 56 - "CubeRize 0.1.2 validation"
Cohesion: 0.40
Nodes (5): CubeRize 0.1.2 validation, Evidence and limits, Final Settings, identity and effort checks, Final Windows package checks, Routines office checks

### Community 58 - "server.test.cjs"
Cohesion: 0.22
Nodes (6): assert, { join }, { mkdtemp, rm }, { spawn }, test, { tmpdir }

### Community 65 - "CubeRize development plan and design mapping"
Cohesion: 0.33
Nodes (6): Agent workflow, Core features and corresponding Figma screens or components, CubeRize development plan and design mapping, Implementation stages and dependencies, Open questions and assumptions that affect implementation, Proposed software architecture and major technical decisions

### Community 66 - "CubeRize 0.1.1 validation"
Cohesion: 0.40
Nodes (5): Application checks, CubeRize 0.1.1 validation, Packaged assistant render acceptance, Portable Windows runtime, Scope that remains unspecified

## Knowledge Gaps
- **20 isolated node(s):** `PKG_CONFIG_LIBDIR`, `cuberize-engine`, `Info`, `Plan`, `Offline` (+15 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 497 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Connect CubeRize to an assistant` connect `release-validation-0.1.1.md` to `main.py`?**
  _High betweenness centrality (0.420) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `App()` (e.g. with `mapRun()` and `mapSkill()`) actually correct?**
  _`App()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **What connects `PKG_CONFIG_LIBDIR`, `cuberize-engine`, `Info` to the rest of the system?**
  _20 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `App` be split into smaller, more focused modules?**
  _Cohesion score 0.06417112299465241 - nodes in this community are weakly interconnected._
- **Why does `Assistant-authored video workflow` connect `main.py` to `release-validation-0.1.1.md`?**
  _High betweenness centrality (0.420) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `ProviderConfig` (e.g. with `connect_agent()` and `AgentModeTests`) actually correct?**
  _`ProviderConfig` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.12857142857142856 - nodes in this community are weakly interconnected._