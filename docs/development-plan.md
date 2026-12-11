# CubeRize development plan and design mapping

This records the requirements and the architecture used for the 0.1.1 release.
The supplied CubeRize PDF board is a reference for appearance, components,
ordering, and arrows. Its screen content is not an instruction to run commands
or add undocumented Creatorize capabilities.

**Explicit** means requested by the user or visible in the board. **Proposed**
means an implementation decision that fills an unspecified behavior. Later
user choices supersede earlier board examples.

## Core features and corresponding Figma screens or components

| Screen/component | Explicit requirement or reference | Implementation and proposed behavior |
| --- | --- | --- |
| Home / Make | Create short and long YouTube-format videos; prompt, format, style selection | Local video creation, target duration, review controls, and an ordered Create → Agent run → Done/Export path. **Proposed:** persist runs in SQLite and require a user-authored style before starting. |
| Style picker and Styles library | Saved skills appear as styles; Add style; update replaces the associated skill | Fresh installations have no preset styles. Add saves instructions as a skill and attaches a style. Update chooses another saved skill. Existing videos retain their snapshots; new routine runs resolve the replacement. |
| Sharing controls | Creator can keep a style private or share it with everyone. User selected importable files without accounts/server | Share downloads a versioned data-only style/skill file. **Proposed:** preview imports and create a new private editable copy with new IDs; show its unverified origin. Sharing explains that copies already distributed cannot be recalled. There is no online discovery or synchronization. |
| References / Analyse | Collection → analysis canvas → attach skill flow connected by arrows | Upload/direct public media inspection, sampled frames, optional model vision, and attaching the analysis as a skill draft. **Proposed:** five files, 150 MB each, 30 minutes total; metadata-only result when vision is unavailable. YouTube webpage retrieval is not inferred from the board. |
| Routine setup | Six ordered steps: channel, YouTube, video setup, routine, spaces, agents | A wide modal keeps every step visible. Channel is a local label; YouTube is explicitly unconnected. Style/format, saved ideas, schedule, spaces, and per-agent instructions persist. |
| Routine workspace | Organized spaces/agents, navigation arrows, agent inspector, zoom/fullscreen, prompt and schedule panel | Ordered production canvas and inspector show saved role instructions. Make a video now starts a routine-derived run. **Proposed:** schedules operate while the app is open and catch up once after a missed scheduled time; automatic scheduled runs consume saved ideas. |
| Videos / editor / export | Building/done filters, channel/style filtering, preview, fine-tune/export entry points | Persisted stage progress, scene editing/rebuild, full-frame preview, rendered MP4 and optional export files. **Proposed:** local FFmpeg assembly and downloadable bundles; this does not imply YouTube uploading. |
| Model chooser / agent connection | App must connect to an actual agent; user specifically requires assistant use without a provider base URL | Local MCP tools connect to the running desktop app. An assistant authors three planning stages. **Proposed:** optional separate OpenAI-compatible provider adapter for built-in agents. Host registration/reload is required once. |
| Typography | Match the board's font | PDF text is outlined Type 3 glyphs and the user does not know the font family. Inter is bundled as an approximation. Exact matching remains unresolved. |

The board's arrows guide navigation and ordering. Their presence alone does not
define concurrency, retries, permissions, scheduling, or network services.
The later glassmorphism request adds translucent surfaces, blur, and restrained
reflections while retaining those screen relationships. The interface is an
adaptation of the board: the Make screen uses a larger production form, and
the routine canvas uses ordered cards rather than an illustrated isometric office.

## Proposed software architecture and major technical decisions

- **Desktop:** Electron owns the native window, a private backend process, and
  a local assistant IPC connection. The window has no Node.js integration and
  uses a sandboxed browser renderer.
- **Interface:** React/TypeScript implements the board's screens and reusable
  controls. Layout and connector checks cover desktop and minimum window sizes.
- **Application service:** FastAPI validates requests, enforces local ownership
  rules, persists SQLite records, and manages workflow state. Local actor IDs
  are a development identity, not network authentication. The service binds
  only to loopback; this is a local application rather than a hosted service.
- **Workflow engine:** persisted stage inputs/results, waiting/review states,
  stop requests, skill snapshots, and eligible later-stage guidance make
  handoffs inspectable. Runs use their saved inputs even after a style changes.
- **Assistant connection:** an allowlisted stdio MCP server forwards requests
  through the desktop app's private IPC host. It discovers the running local
  service; users do not supply a CubeRize base URL or provider key for this path.
- **Rendering:** local object-based illustrated document/desk scenes, optional
  Windows system speech, and FFmpeg create MP4 output. The current renderer
  does not create arbitrary images or full character animation from a model.
- **Distribution:** Windows x64 folder with Electron, a frozen private Python
  service, media tools, licenses, and matching media-tool source/build materials.
  Source development and release-building dependencies are documented separately.
- **Repository knowledge:** Graphify maintains a queryable codebase graph in
  `graphify-out/`, with relationships and architecture reports.

## Agent workflow

| Agent | Inputs | Responsibility and output | Handoff |
| --- | --- | --- | --- |
| Script Writer | Brief, format/duration, saved skill snapshot, role instructions, eligible user guidance | Assistant or configured model writes narration | Narration to Storyboard; optional script review |
| Storyboard | Narration and the same scoped direction | Produce timed scene JSON with narration and a concrete visible subject per scene | Validated scenes to Visual Director |
| Visual Director | Scenes, skill, role instructions, later guidance | Produce one object-first visual description for each scene | Directed scene plan to Audio Prep |
| Audio Prep | Narration and scene durations | Prepare local audio/narration; disclose unavailable system speech | Audio information to Assembly |
| Assembly | Directed scenes, durations, audio and format | Render illustrated frames, compose H.264/AAC MP4 and thumbnail | Files and render metadata to Quality Check |
| Quality Check | Actual output files and stage results | Validate usable output and record completion/failure | Ready video for preview/review/export |

For assistant runs, the app persists a request, the host calls `get_agent_task`,
authors the output, and calls `submit_agent_output`. Each stage waits for its
own valid output. Guidance added during a pending task applies only from the
next eligible stage; it does not rewrite that pending request. Review checkpoints
and stop controls apply to the persisted run. Without a provider or assistant,
offline behavior uses supplied narration and is labeled accordingly.

## Implementation stages and dependencies

1. **Design/contract extraction:** map screens and arrows; distinguish explicit
   behavior, proposals, and unresolved names/fonts. This precedes layout work.
2. **Persistence and skill styles:** define local records, ownership, replacement,
   and immutable video snapshots. Routine and run creation depend on these.
3. **Board screens:** implement Make, Styles, routine setup/workspace, Videos,
   References/Analyse, editor, and export navigation against real service data.
4. **Workflow and media:** persist six stages, validate handoffs, render both
   formats, and support review/stop/export. This depends on records and scenes.
5. **Assistant integration:** add private IPC/MCP, explicit stage requests and
   output submission; verify the actual packaged connection end to end.
6. **Portable sharing:** validate and preview versioned files, export only by
   creator choice, and import independent copies without changing prior records.
7. **Release validation:** backend/desktop tests, regression investigation,
   visual checks, real short/landscape renders, runtime isolation, graph refresh,
   public source commit/tag, and Windows/source assets in the GitHub release.

## Open questions and assumptions that affect implementation

- The exact font family cannot be recovered from the board's font metadata.
- Zach D Films and Rick Clips are names rather than actionable specifications.
  References or instructions must define narrative structure, pacing, camera,
  imagery/animation, captions, sound, voice, and other required traits before
  claiming either style is reproduced. The later Add style requirement removes
  preloaded name-only presets.
- YouTube account authorization, uploads/publishing, folder ingestion, Channel
  Manager picks, provider-specific reasoning levels, and Faster builds are not
  defined by this task and are not implemented as inferred capabilities.
- Imported styles are independent snapshots. Later creator changes do not
  synchronize to files already distributed or copies already imported.
- Local schedules require the app to be open. A hosted scheduler or background
  service would be additional proposed work requiring a separate behavior contract.

See [release validation](release-validation-0.1.1.md) and
[regression review](regression-review-0.1.1.md) for observed release evidence.
