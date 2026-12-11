# Changelog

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
