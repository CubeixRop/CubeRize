# CubeRize Desktop

CubeRize runs in its own native Electron window. The desktop process starts a
private FastAPI service on an available loopback port and stops that process
tree when the app closes. The same interface remains available for browser
development; a browser tab is not required for desktop use.

## Launch from source

Install Node.js 22.12+, Python 3.12, stable Rust with Cargo, FFmpeg and FFprobe.
On Windows x64 install the Visual Studio C++ build tools or the Rust GNU
toolchain (`rustup toolchain install stable-x86_64-pc-windows-gnu`).
In the repository root, run:

```powershell
python -m pip install -r server/requirements.txt
npm ci
npm run desktop
```

`desktop` builds the Rust engine and UI and starts the native app. A Python virtual environment
in `server/.venv` or `.venv` is detected automatically. Otherwise Python is found
on `PATH`. Set `CUBERIZE_PYTHON` to a Python executable path to select another
installation; do not include command arguments in that variable.

The desktop app stores SQLite data and rendered media in the OS app-data
directory for CubeRize (on Windows, normally `%APPDATA%/CubeRize`). It does not
write runtime data into the installed application directory.

## Connect Codex without a provider URL

Leave CubeRize open and register its local assistant bridge once:

```powershell
codex mcp add cuberize -- "C:\Path\To\CubeRize.exe" --mcp
codex mcp get cuberize
```

Reload or restart Codex so it loads the new tools. Then ask Codex to use
CubeRize to create a video. The assistant writes the script, storyboard, and
visual direction; CubeRize handles the local audio, assembly, and quality
checks. This connection requires no provider base URL or API key. Existing
conversations cannot acquire newly registered tools until the host reloads
them. See [Assistant connection](../docs/assistant-connection.md) for other
MCP-capable hosts and the stage handoff details.

## Optional built-in provider agents

Open **Settings → AI connection** to connect OpenAI, Anthropic, or a compatible
endpoint for the Script Writer, Storyboard, and Visual Director. The official
Anthropic endpoint uses native Messages requests. You can also configure these variables in the
environment that launches the desktop app:

```powershell
$env:CUBERIZE_AI_BASE_URL = "https://api.openai.com/v1"
$env:CUBERIZE_AI_MODEL = "your-enabled-model"
# Supply CUBERIZE_AI_API_KEY through your secret manager or process environment.
npm run desktop
```

You can use a local OpenAI-compatible endpoint as well. A ChatGPT subscription
or a custom GPT chat link is not an API endpoint. Provider API access and an
enabled model are required for a hosted connection.

Session API keys stay in backend memory; launch keys come from its process environment. The desktop renderer has
no Node.js access or bridge to environment variables. The app does not save
keys to files, return them in provider status, or print backend output. Restart
the desktop app after changing its environment. If no endpoint and model are
configured, videos can use the supplied brief without claiming model output.

## Appearance and window size

Settings contains Light/Dark/System themes, gradient colors and intensity, UI
font choices, and a switch for animations. The local database stores these
non-secret choices across desktop restarts. Reduced motion on the device also
disables animated transitions. The desktop window supports 760 × 560 and larger
sizes; the office inspector scrolls below the room when space is narrow.

## Build an executable folder

Windows x64 packaging requires Node.js/npm, Rust/Cargo, Python 3.12, the `uv` build tool,
and FFmpeg build inputs on the build machine. The checked-in
`runtime-requirements.txt` pins and hashes the Python build dependencies.

```powershell
$env:CUBERIZE_FFMPEG_DIRECTORY = "C:\Path\To\Prepared-FFmpeg-Bundle"
npm run desktop:package
```

The native app is written to `release/CubeRize-<platform>-<architecture>/`.
When an older package is running, use a separate output directory to avoid
Windows file locks and keep that release intact:

```powershell
$env:CUBERIZE_PACKAGE_OUT = Join-Path (Get-Location) 'release/v0.1.6'
npm run desktop:package
npm run desktop:test
```

Both packaging and the packaged MCP test honor `CUBERIZE_PACKAGE_OUT`. In this
example the app is in `release/v0.1.6/CubeRize-win32-x64/`; use that path for
runtime/native checks. Remove the variable to return to the default output.

The manual **Native Windows editing regression** GitHub Actions workflow accepts
comma-separated release versions and checks their ZIP hashes before exercising
real Home selection/history/clipboard behavior in a disposable Windows runner.
`native-editing-smoke.cjs` refuses local use to preserve the shared desktop
clipboard. Keep that guard intact. Its short-lived workflow token needs push
access to download draft releases; no personal token is supplied to the runner.

On Windows x64, keep the whole folder together and launch `CubeRize.exe`. The
package includes Electron/Node.js, the interface, `resources/server/runtime/cuberize-engine.exe`, a frozen Python service with
its dependencies, and private `ffmpeg.exe`/`ffprobe.exe` tools. End users do not
install Python, Node.js, or FFmpeg separately. Windows' optional speech voices
remain operating-system features; rendering can use silence when unavailable.
This is a portable application folder, not an installer or a single-file app.
The package is unsigned. No account or elevated installation is needed by the app.

The build creates an isolated Python environment under
`artifacts/desktop-runtime-build/.venv`; it does not freeze the build machine's
general Python environment. PyInstaller includes only the dependency graph of
`desktop/service.py`, the built interface, the Windows narration helper, and
timezone data. Credentials, local
databases, generated media, and development virtual environments are excluded.
The service always listens on loopback. The packaged executable retains the
same `--mcp` entry point used in the connection instructions above.

For a release, `CUBERIZE_FFMPEG_DIRECTORY` points to a prepared directory with
`ffmpeg.exe`, `ffprobe.exe`, and `notices/`. The notices must include `LICENSE`,
`provenance.json`, and `SOURCE-MANIFEST.json`; additional dependency license
texts and the source build script are copied too. The source manifest identifies
the matching source archive distributed alongside the application release.
The helper verifies both tool versions, libx264 support, and absence of nonfree
configuration, then adds binary hashes to the packaged notices.

For local development builds without that setting, the packager can find an
installed distribution containing
`bin/ffmpeg.exe`, `bin/ffprobe.exe`, `LICENSE`, and `README.txt`. Set
`CUBERIZE_FFMPEG_ROOT` to select that distribution's root directory explicitly.
Both tools must report the same version, libx264 must be enabled, and nonfree
builds are rejected. The renderer requires libx264, so the selected FFmpeg build
is GPL licensed. Keep `resources/server/notices/` with the package: it contains
CPython and dependency license texts, the upstream FFmpeg README/configuration,
source references, and binary hashes. Public redistribution must also provide
matching corresponding source and build materials alongside the binary release;
the included source links alone do not establish compliance. See
[runtime notices](RUNTIME-NOTICES.md).

Build the UI before calling `buildRuntime` directly. `npm run desktop:package`
does that automatically. Regenerate the dependency lock after an intentional
dependency update with:

```powershell
uv pip compile server/requirements.txt desktop/build-requirements.in --output-file desktop/runtime-requirements.txt --generate-hashes
```

Electron starts `resources/server/runtime/CubeRizeService.exe` when present and
prepends `resources/server/tools` to the child service's PATH. This does not
change the machine's PATH. Source launches retain the Python fallback described
above. Moving only `CubeRize.exe` out of the folder will break its runtime.

## Verify

```powershell
npm run desktop:test
npm run desktop:smoke
```

The smoke check starts the real local service and loads the interface in a
hidden native window, then shuts both down. It requires the same Python setup
as normal source development. To verify a package, run its `CubeRize.exe
--smoke-test`; it uses the bundled service. It reports success without printing
provider details. Test packaged startup with a PATH containing only Windows
system directories to confirm that development runtimes cannot mask a missing
dependency.

The frozen service also has an end-to-end smoke check that deliberately supplies
only Windows system directories in PATH, disables external Python selection,
and verifies the interface, timezone data, rendering, and export files:

```powershell
node desktop/runtime-smoke.cjs release/CubeRize-win32-x64/resources/server
```
