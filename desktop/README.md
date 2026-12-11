# CubeRize Desktop

CubeRize runs in its own native Electron window. The desktop process starts a
private FastAPI service on an available loopback port and stops that process
tree when the app closes. The same interface remains available for browser
development; a browser tab is not required for desktop use.

## Launch from source

Install Node.js 20.19 or newer (or 22.12+), Python 3.10 or newer, and FFmpeg.
In the repository root, run:

```powershell
python -m pip install -r server/requirements.txt
npm ci
npm run desktop
```

`desktop` builds the UI and starts the native app. A Python virtual environment
in `server/.venv` or `.venv` is detected automatically. Otherwise Python is found
on `PATH`. Set `CUBERIZE_PYTHON` to a Python executable path to select another
installation; do not include command arguments in that variable.

The desktop app stores SQLite data and rendered media in the OS app-data
directory for CubeRize (on Windows, normally `%APPDATA%/CubeRize`). It does not
write runtime data into the installed application directory.

## Connect a GPT-compatible agent

CubeRize uses an OpenAI-compatible chat-completions endpoint for the Script
Writer, Storyboard, and Visual Director. Configure these variables in the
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

The API key stays in the backend process environment. The desktop renderer has
no Node.js access or bridge to environment variables. The app does not save
keys to files, return them in provider status, or print backend output. Restart
the desktop app after changing its environment. If no endpoint and model are
configured, the visible offline mode remains available.

## Build an executable folder

```powershell
npm run desktop:package
```

The native app is written to `release/CubeRize-<platform>-<architecture>/`.
On Windows, launch `CubeRize.exe` from that folder. This build includes Electron,
the interface, and the Python service source. Python, the packages in
`server/requirements.txt`, and FFmpeg remain prerequisites; this is not yet a
self-contained installer. Credentials, local databases, generated media, and
virtual environments are excluded from the package.

## Verify

```powershell
npm run desktop:test
npm run desktop:smoke
```

The smoke check starts the real local service and loads the interface in a
hidden native window, then shuts both down. It requires the same Python setup
as normal desktop use. It reports success without printing provider details.
