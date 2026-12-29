# Changelog

## 0.1.6 - 2026-12-29

- The Windows app now bundles a Rust engine for workflow checkpoints, storyboard timing, video assembly, file checks and exports. The React/TypeScript editor reports the engine version, verified resolution, and how many scenes have narration.
- Scene encoding uses up to two FFmpeg workers per job. Rust assembles scenes in order, encodes AAC once and checks the output with FFprobe before publication. Stopping an encode keeps the previous video.
- Python continues to handle model requests, sampled-frame vision analysis, local storage, scheduling, illustrations and system speech. SQLite transactions now release their handles promptly on Windows.
- Source builds require Rust and Cargo. For Windows, extract the entire portable ZIP into a fresh folder. See [release checks](docs/release-validation-0.1.6.md).

## 0.1.5 — 2026-12-23

- Added explicit window-scoped select-all, copy, cut, paste, undo and redo accelerators while preserving the menu-free window, F11 and bounded zoom. Ordinary typing, AltGr and unrelated modifier combinations pass through.
- Gave each Electron MCP launcher a private temporary profile and disabled its GPU initialization to prevent shared Chromium cache collisions with the desktop or another assistant session. Added simultaneous packaged-session coverage that checks stderr for cache failures.
- Updated package/API/MCP/executable metadata, the complete portable Windows ZIP, matching media source archive, checksums, maintenance navigation and knowledge graph for 0.1.5.
- Validation includes 74 backend tests, 19 desktop/MCP tests, native startup/drag/edit checks, 23 Home checks, 16 Settings/office checks and complete narrated short/long assistant render/export runs. See [release validation](docs/release-validation-0.1.5.md) and [regression review](docs/regression-review-0.1.5.md) for exact coverage and limits.

## 0.1.4 — 2026-12-13

- Capitalized the upper-left CubeRize wordmark and the app/page title to match the product name.
- Updated package and API version metadata for 0.1.4.
- Validation: lint, production UI build, 74 backend tests, and 15 desktop/MCP checks passed. Regression discovery reviewed all 33 changed paths and found one unresolved Windows editing-shortcut candidate. The paired native keyboard experiment could not run because the available background input path blocks keyboard chords; no regression is confirmed. See the 0.1.4 validation and regression review for exact scope and limits.

## 0.1.3 — 2026-12-12

- Added a true-black dark workspace with a restrained reactive dot/grid field. Home limits it to the area above Made with CubeRize; the gallery remains plain. Light mode uses fine grey dots on off-white without grid lines. Dots fade near the pointer and return as it moves; motion-disabled settings make the change immediate. The same canvas stays available in the routine office fullscreen view. Configurable gradients color glass surfaces while the canvas keeps its neutral base.

- Enlarged and lowered the Home composer, moved the gallery farther down, removed its eight-video limit, and grouped videos by saved style with normal vertical scrolling. The style picker scrolls within available height and stays above gallery cards.
- Rebuilt Home around the supplied two-card composer: tabs above the prompt, a compact style/Short–Long/duration toolbar, a smaller send arrow, and a collapsible video gallery. Saved skills remain the style source; no preset styles or sample videos are installed.
- Added a duration dropdown that displays minutes/seconds and accepts an exact seconds value. Removed the prompt resize handle and unnecessary format icons.
- Made gradient Off cover CSS interface surfaces in both themes, retaining the requested office dot pattern and actual media.
- Removed the Local workspace and promotional sidebar cards; placed navigation buttons in a rounded floating card and matched the reference outline icon categories.
- Removed the native menu/title strip, added an Electron drag region, retained native window controls, and preserved F11 and zoom shortcuts.
- Serialized assistant task identity updates with output submission so a concurrent task read cannot restore a stale pending record over accepted output.
- Allowed upcoming-stage guidance on assistant-authored runs without configuring a provider base URL.
- Isolated native smoke tests from the user profile and added a separate packaging output option to preserve a running older release.
- Added root AGENTS.md, a full read-only repository map, maintenance handoff, and refreshed Graphify artifacts.

See [validation](docs/release-validation-0.1.3.md) and [regression review](docs/regression-review-0.1.3.md). The regression campaign has one unresolved candidate and no independently confirmed regression; its automatic-review interruption is documented.

## 0.1.2 — 2026-12-12

- Added a macOS-inspired Settings dialog containing AI connection/model selection and durable appearance preferences: light/dark/system themes, gradient colors/intensity, UI fonts, and an animations toggle that honors reduced motion.
- Renamed Create video to Home, removed the account footer, hierarchy breadcrumbs and top provider status, and replaced handcrafted navigation icons with a consistent Lucide set.
- Added provider/model-specific effort and thinking controls to routine agent setup, including native Anthropic requests. Assistant MCP tasks carry explicit host-controlled preferences without claiming to change the host's runtime setting.
- Identified Codex room agents from the MCP client's reported identity; generic and offline agents retain their ordinary appearance. Added restrained canvas dots and moved numbered tasks beside the zoom/fullscreen controls.
- Added compact-window layout support down to 760 × 560 and retained the larger reference office composition.
- Updated Zod to 4.6.7, compatible with the current MCP SDK, resolving the dependency audit's constrained-collection memory advisory.
- Replaced the flat Routines workspace with the requested isometric production office: six furnished rooms, small robot agents, windows, plants, glass partitions, floating room labels, a dotted canvas, and a compact ordered production path.
- Connected room, stage-path, and agent-list selection to the six existing workflow agents and their saved instructions. The glass activity rail shows actual run stages, waiting items, videos, schedule state, and routine context.
- Kept routine selection, setup, multiple production spaces, saved-idea runs, new-prompt runs, the idea queue, zoom/fullscreen, and editor navigation available in the office layout.
- Fixed failed routine prompt submissions clearing the user's draft. Failures now retain the prompt and show a recoverable inline error.
- Gave waiting items their actual video title and required stage action, and distinguished “Awaiting approval” from the Review agent. Removed redundant local-workflow and offline status chrome at the user's request.
- Fixed native desktop shutdown leaving its private service running: Electron now waits for the assistant pipe and service cleanup before exiting.
- Fixed office cropping at the 1000 × 680 desktop minimum, increased the selected-agent Edit target, and named the compact setup control for keyboard and assistive-technology access.

This patch keeps the portable Windows distribution and assistant connection
introduced in 0.1.1. The office represents the six supported agents; reference
labels such as Publishing or Council do not add new backend capabilities.
See [0.1.2 validation](docs/release-validation-0.1.2.md) for the observed checks
and their limits. The published 0.1.1 release and its regression report remain
unchanged.

## 0.1.1 — 2026-12-11

- Added a local MCP bridge so a supported assistant can create and direct videos in the running CubeRize desktop app without a provider base URL.
- Added assistant-authored Script Writer, Storyboard, and Visual Director handoffs while keeping audio, assembly, and quality checks in the local workflow.
- Kept fresh style libraries empty; saved skills are displayed as styles, and replacing a style's skill affects future routine runs while existing videos retain their snapshots.
- Added creator-controlled style sharing through downloadable, versioned `.cuberize-style.json` files. Import previews the instructions and creates an independent private style and skill with fresh IDs and a visible origin label, without an account or server. Shared files cannot be revoked; imports validate the data-only schema and enforce a 256 KB limit.
- Restored the legacy fallback prompt for preexisting routines that have an empty prompt, so records created before the idea-queue update can still run after upgrading.
- Fixed assistant-stage requests omitting routine space instructions; added coverage for role-specific instructions and later-stage user guidance.
- Improved routine setup and workspace flows for channel labels, production spaces, agent instructions, and run prompts. Fixed clipped setup steps and mispositioned agent connectors.
- Fixed portrait previews overflowing their player; short and landscape frames now remain fully visible at desktop and minimum window sizes.
- Included the Windows narration helper in the frozen service so packaged renders can use installed system speech voices.
- Applied the requested glassmorphism treatment to the desktop workspace, with translucent panels, soft borders, restrained reflections, and consistent control hierarchy.
- Built a Windows desktop executable folder and verified the packaged executable's MCP handshake and tool path.

### Windows package requirements

The Windows archive includes `CubeRize.exe`, Electron, a private frozen Python service, and FFmpeg/ffprobe. Extract the complete folder and run the executable; separate Python, Node.js, and FFmpeg installations are not required for the packaged app. This is a portable folder rather than an installer. Matching media-tool sources and build scripts accompany the release. See [desktop setup](desktop/README.md) and [assistant connection](docs/assistant-connection.md).

### Known scope limits

YouTube account linking and publishing are not implemented. The exact Figma font and the defining characteristics of Zach D Films and Rick Clips remain unknown. Assistant connection requires an MCP-capable host and a host reload; a conversation already in progress cannot add tools dynamically.

Validation and the scoped regression review are recorded in [release validation](docs/release-validation-0.1.1.md) and [regression review](docs/regression-review-0.1.1.md). The frozen v0.1.0 campaign found no confirmed regressions; its sole reproduced compatibility difference was adjudicated as intentional validation.
