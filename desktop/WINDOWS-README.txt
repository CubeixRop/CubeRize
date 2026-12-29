CubeRize 0.1.6 - Windows x64

Extract the entire archive, then open CubeRize.exe.
Keep resources/ and all other supplied files beside the executable.
The package includes the Rust production engine, private Python service and
FFmpeg/ffprobe tools. No separate developer runtimes are needed to run it.
This is a portable application folder, not an installer.

Your data stays in your Windows account's application-data folder, normally
%APPDATA%\CubeRize. Replacing the application folder does not replace your data.

Connect Codex without a provider URL:

1. Leave CubeRize open.
2. Register the local bridge once in a terminal with Codex CLI installed:
   codex mcp add cuberize -- "C:\Your\CubeRize\CubeRize.exe" --mcp
3. Reload/restart Codex so it loads the tools, then ask it to use CubeRize.

The assistant writes script, storyboard, and visual direction through the local
MCP bridge. CubeRize handles audio preparation, assembly, and file checks.
Other MCP-capable hosts can launch the same executable with --mcp.
The optional built-in model provider settings are a separate connection path.

Styles start empty. Use Add style to save skill instructions.
Share downloads an importable .cuberize-style.json file. Import style file
creates a private editable copy; shared files cannot be recalled.

Open Settings for AI connection and appearance. Theme, gradient, font, and
animation preferences are saved on this device across app restarts.
Routine setup offers supported effort/thinking choices for each model agent.
MCP task preferences do not change your assistant host's own effort setting.

The local renderer creates illustrated document/desk scenes. It does not
generate arbitrary images or character animation. YouTube login, upload, and
publishing are not included. System narration depends on Windows speech voices;
the app reports when narration is unavailable.

Open-source code and full documentation:
https://github.com/CubeixRop/CubeRize

Notices:
Electron/Chromium notices are in LICENSE and LICENSES.chromium.html.
React and Inter notices are in third-party-notices/.
Lucide icon notices are in third-party-notices/lucide-react.txt.
The OpenAI/Codex identification mark remains its owner's trademark. It identifies
a client-reported Codex stage and does not imply endorsement of CubeRize.
Rust notices are in resources/server/notices/rust/.
Python and its dependencies are in resources/server/notices/python/.
The independent FFmpeg/x264 tools are GPL-2.0-or-later; their notices, exact
source manifest, and build configuration are in resources/server/notices/ffmpeg/.
Matching media sources and build scripts are available with this release:
https://github.com/CubeixRop/CubeRize/releases/tag/v0.1.6
See CubeRize-media-sources-v0.1.6.tar.gz.
