# CubeRize v0.1.5

This release adds explicit editing shortcuts to the menu-free desktop window and isolates assistant launcher caches so simultaneous MCP connections do not contend with the desktop cache. It preserves the Home layout, saved skill styles, appearance settings and routine office.

Download **CubeRize-Windows-x64.zip**, extract the complete folder and run **CubeRize.exe**. The separate EXE is also provided, but needs the adjacent support files from the ZIP. This is a portable Windows x64 app, not a self-contained installer. Python, Node and FFmpeg are bundled for packaged use.

Validation passed lint/build, 74 backend tests, 19 desktop/MCP tests including parallel packaged sessions, native startup/drag/editing, 23 Home checks, 16 Settings/office checks, frozen-service rendering and captioned exports. Actual short and long assistant-authored runs completed all six stages with system narration and no provider base URL.

The regression investigation compares pinned v0.1.2 and v0.1.4 sources across all 37 changed paths. One candidate was rejected after paired text/history observations, hosted copy/cut/paste checks and independent read-only adjudication; no regression was confirmed. The dedicated independent live replay was blocked by automatic host review, so it is not counted as successful replay. Physical keyboard routing and every other control/platform remain outside that exclusion.

The actual v0.1.5 uploaded ZIP also passed [hosted native editing acceptance](https://github.com/CubeixRop/CubeRize/actions/runs/51241422288), including real clipboard values, with its native menu absent. See [validation](https://github.com/CubeixRop/CubeRize/blob/main/docs/release-validation-0.1.5.md) and [regression review](https://github.com/CubeixRop/CubeRize/blob/main/docs/regression-review-0.1.5.md) for evidence and limits. No release can establish that every possible input is bug-free.

The final regression report was generated in HTML, Markdown and JSON, with matching outcome counts and 29 valid evidence links. Its sealed local evidence paths and retained execution limits are listed in the regression review.

The dependency audit retains a high advisory in development-only macOS packaging tooling and a low advisory in the shipped Hono dependency's unused Lambda adapter path. No reachable exposure was demonstrated in the reviewed Windows desktop entry paths. Exact versions, scope and remaining dependency maintenance are documented in validation.

Matching media-tool source/build materials and SHA256SUMS.txt accompany the release. The repository includes maintained AGENTS.md, navigation/state documents and a Graphify AST code refresh (1,098 nodes). Changed documentation prose has not received a fresh semantic extraction.
