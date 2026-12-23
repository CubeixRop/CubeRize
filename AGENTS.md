# CubeRize agent instructions

## Start every run or update here

1. Read this file, `README.md`, `docs/maintenance-state.md`, and
   `docs/repository-map.md`. Read the relevant latest `CHANGELOG.md` entry.
2. Run `git status --short` and inspect the current branch/HEAD. Preserve unrelated
   user changes. Read the version from `package.json`; do not infer it from old
   release notes or a previous conversation.
3. Use the existing knowledge graph before source exploration as described below.
   Treat the repository map as navigation, and verify behavior in current source.
4. Check the active user request against the maintenance state. Continue unfinished
   work without repeating completed builds or assuming old test results still apply.
   Historical validation documents describe their stated revisions only.

## Read-only subagents

- Use fresh, read-only subagents to map or review independent repository areas.
  The repository map covers the frontend, API/workflow, assistant bridge, desktop
  runtime, tests, documentation, assets, and build configuration.
- Include these instructions and the Graphify query-first rule in every exploring
  subagent prompt. Assign a clear scope and ask for paths, findings, and evidence.
- Subagents must not edit source or project files, regenerate repository artifacts,
  alter Git state, install dependencies, publish, or access production user data.
  The coordinating agent owns implementation, tests/builds, Graphify updates,
  documentation changes, commits, and releases.
- A requested regression-hunt campaign may retain its required evidence and private
  experimental builds outside the repository. That does not authorize a worker to
  patch the application. Keep frozen sources and separate experiments intact.

## Graphify

- When `graphify-out/graph.json` exists, run `graphify query "<question>"` before
  the first grep, text search, or source-file read for a codebase question.
- Read raw source only for files/lines located by the graph or a previous read.
  Use `graphify path "<A>" "<B>"` for relationships and
  `graphify explain "<concept>"` for a focused concept.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation.
  Read `GRAPH_REPORT.md` for architecture or when focused queries are insufficient.
- After modifying code, run `graphify update .` (AST update; no provider key needed).
  Keep the tracked graph/report/HTML/manifest current. Whole-file graph diffs are
  expected; do not omit the rebuild merely to reduce diff size.
- If Graphify is unavailable, report the limitation and use the installed Graphify
  skill's graph traversal fallback. Do not pretend a query ran.

## Product and data invariants

- CubeRize is a local desktop video workflow. Its six stages are `script`,
  `storyboard`, `visuals`, `audio`, `assembly`, `qa`; the first three can use an
  assistant/provider. Do not imply unsupported YouTube publishing or account linking.
- Styles point to saved skills. Replacing a style's skill changes future runs;
  existing video/run snapshots remain unchanged. Sharing uses importable files,
  with imported styles becoming independent private copies.
- Keep provider capabilities model-specific. Unknown providers/models use Automatic.
  MCP effort is a request to its host, not a way to force host runtime settings.
- Keep the office geometry and semantic labels aligned, preserve light/dark themes,
  animation settings, and compact window layouts. The supplied PDF font is unknown;
  Inter is the bundled default, not a claim of an exact font match.
- Video frames must have visible objects, including the opening three seconds.
  Do not ship flat white text on a black field as the video content.
- Preserve the loopback-only service and sandboxed renderer. Actor/client display
  identities are not authentication or a public multi-user security boundary.
- Never print, log, commit, or place credentials in files. Do not read private IPC
  tokens, dump environments, or package user databases/media/reference uploads.

## Verification and safe runtime use

From the repository root, choose checks appropriate to the change:

```powershell
npm run lint
npm run build
npm run desktop:test
```

Run backend tests from `server/` using Python 3.12 with the runtime dependencies
and test-only `httpx`, for example:

```powershell
uv run --isolated --no-project --python 3.12 --with-requirements ../desktop/runtime-requirements.txt --with httpx python -m unittest discover -s tests -q
```

For API/runtime experiments, set `CUBERIZE_DB_PATH` and `CUBERIZE_MEDIA_ROOT` to a
new temporary directory before importing/starting the service. Direct source API
defaults to `server/cuberize.db` and `server/media`; normal Electron data is in the
OS app-data `CubeRize` directory. Do not open these production stores in tests.
`CUBERIZE_DATA_DIRECTORY` overrides the MCP bridge directory, not Electron's DB.

Normal `npm run desktop` opens user data and can tick saved schedules. Native
`--smoke-test` launches use a fresh temporary Electron profile as of v0.1.3;
`desktop:smoke` also builds source first, so it is not read-only exploration.
For an already built package, the isolated frozen runtime check is:

```powershell
node desktop/runtime-smoke.cjs release/CubeRize-win32-x64/resources/server
```

Use private temporary data for native/UI checks too. Stop only test-owned processes.
Never claim a skipped packaged/media test proves the package/render works.
`desktop/native-editing-smoke.cjs` is guarded for disposable GitHub-hosted Windows
runners because it changes clipboard state. Keep that guard; do not spoof its
environment locally. The manual `native-editing.yml` workflow downloads and
hash-checks release ZIPs with a short-lived repository token.

## Finish an update

- Update `docs/maintenance-state.md` with current results, remaining work, and
  concrete evidence paths. Update the repository map when ownership changes.
- For releases, keep package/lock/API/MCP/documented versions consistent. Rebuild
  the Windows package, run native/runtime and relevant UI/agent acceptance, and
  verify uploaded hashes. Keep previous releases intact.
- Set `CUBERIZE_PACKAGE_OUT` to a separate version directory when an older package
  is running; packaging and packaged MCP tests both honor it. Never overwrite a
  running release folder or stop the user's app merely to replace build output.
- Ship licenses, runtime notices, and matching media source/build materials.
  The portable `CubeRize.exe` requires its adjacent support files; do not label it
  a self-contained installer. Include the complete Windows ZIP.
- The regression-hunt skill requires pinned before/after sources, real experiments,
  independent replay/adjudication, and sealed evidence for confirmed regressions.
  Report pre-existing bugs and coverage gaps separately; a green registry is not
  proof of correct behavior.
- Commit the root `AGENTS.md`, maintained navigation/state documents, and refreshed
  graph so the next checkout starts with this context. Summarize actual checks and
  remaining limitations in release notes.
