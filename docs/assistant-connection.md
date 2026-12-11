# Connect CubeRize to an assistant

CubeRize includes a local stdio MCP server for supported assistant clients. It
uses a private IPC socket created by the running CubeRize desktop app and
forwards only allowlisted task requests to that app's own loopback API. It does
not ask for a CubeRize URL, does not start another API process, and does not
make the API available over the network.

## Register the local server

Open CubeRize first and leave it running. Configure your MCP-capable desktop
assistant to launch the packaged CubeRize executable with `--mcp`. For example,
an MCP client configuration may look like:

```json
{
  "mcpServers": {
    "cuberize": {
      "command": "C:/Path/To/CubeRize.exe",
      "args": ["--mcp"]
    }
  }
}
```

For source development, install dependencies and run CubeRize in the desktop
app, then configure Node.js to run `assistant/server.cjs` from the repository
root. The bridge expects CubeRize's default OS app-data directory. MCP uses
stdin/stdout; diagnostic errors are written to stderr. If CubeRize is closed,
the bridge reports that CubeRize must be opened and leaves the MCP client
running so the next tool call can be retried.

After registering the command, reload or restart the assistant host's MCP tool
list. Adding this bridge to the repository does not add tools to an already
running assistant conversation. Whether a future conversation can use local
MCP depends on that assistant host's local-server support and configuration.

For Codex CLI, the source checkout can be registered once for the current user:

```powershell
codex mcp add cuberize -- node "C:\Path\To\CubeRize\assistant\server.cjs"
codex mcp get cuberize
```

Keep the CubeRize desktop app open, then start or reload a Codex conversation so
the host loads the `cuberize` tools. You can then ask the assistant to create or
manage a video in CubeRize; the local MCP bridge supplies the connection, with
no provider base URL or API key required for assistant-authored stages.

## Assistant-authored video workflow

The `start_video` tool creates an assistant-mode run. Poll `get_run` until it is
waiting for an assistant stage, then call `get_agent_task`. That task contains
the stage ID, instructions, brief, output expectation, and request ID. The
assistant writes the stage output and sends it with `submit_agent_output`.
Script output is narration; storyboard and Visual Director outputs are JSON
described in each task. Repeat for Script Writer, Storyboard, and Visual
Director. Audio, assembly, and quality checks use CubeRize's local pipeline.
If the run is paused for review, call `approve_run` after inspecting it, or use
`stop_run` to cancel. `add_run_guidance` supplies direction to a later eligible
assistant-authored stage. Use `list_videos` and `export_video` after rendering.

Other tools list saved styles, save explicit skills and styles, and replace a
style's skill for future runs. The two name-only sample presets are omitted
until they have a real user-authored definition.

## Local connection and provider settings

The MCP bridge is for assistant-authored work and is independent of CubeRize's
optional OpenAI-compatible provider settings. The assistant host's model
generates the three planning-stage outputs; CubeRize does not pass its provider
API key or endpoint to MCP or to the renderer. Users who prefer CubeRize's
own built-in model agents can configure the optional provider in the app.

The app and bridge are designed for one local user. The CubeRize API's actor
header is a local development identity, not account authentication. Keep the
desktop service on loopback and do not treat the named pipe/socket as a
multi-user boundary. The socket uses per-user filesystem permissions on POSIX;
Windows named pipes inherit local OS access controls.
