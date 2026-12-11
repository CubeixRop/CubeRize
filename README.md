# CubeRize

CubeRize is an open-source, local-first desktop app for making long-form and
short-form videos. It follows the supplied CubeRize design board and uses local
skills as reusable styles. It does not reproduce a commercial product.

## Current scope

The interface follows the supplied CubeRize design board. It includes:

- Home modes for **Make**, **References**, and **Analyse**. References and Analyse use the same local video inspection workflow, following the board's arrows from collection to analysis canvas to attaching a skill draft.
- Format selection for short-form and long-form videos.
- A searchable, favoritable style picker, including **Zach D Films** and
  **Rick Clips** as named entries. Their defining characteristics are not
  specified by the design reference, so the app does not infer or promise
  particular traits for either entry.
- Saved skills displayed as styles. A creator can keep a style private or
  share it with everyone. Only the creator can change visibility or update the
  style. Updating replaces the style's skill with another skill; routines that
  use that style read the replacement on future runs, while existing video
  records keep their original style/skill snapshot.
- Routine setup follows the board's six steps: channel label, YouTube connection status, style and format, schedule and idea source, production spaces, and per-agent instructions. Routine runs can be started manually or scheduled by weekday, local time, and daily count. Schedules run while CubeRize is open and collapse missed times to one catch-up run after restart. Only the saved idea list is supported as a schedule source; recording folders and Channel Manager picks remain unavailable.
- A routine workspace with an ordered space-and-agent canvas, clickable role inspector, zoom/fullscreen, idea queue, schedule status, recent videos, and a “Make a video now” prompt. Board labels and arrows are represented as navigation; unsupported YouTube account and publishing behavior is clearly left unconnected.
- A Videos library with building, done, and all states, plus channel and style
  filtering, new-video creation, fine-tuning/editor entry, and export format
  selection.

The production workflow has six persisted stages: Script Writer, Storyboard,
Visual Director, Audio Prep, Assembly, and Quality Check. The first three use an
OpenAI-compatible chat-completions endpoint when `CUBERIZE_AI_BASE_URL` and
`CUBERIZE_AI_MODEL` are configured. You can also open **AI connection** in the app
and connect an OpenAI-compatible endpoint for the current session. The connection
is verified before use; its key stays in backend memory and is cleared from the
form immediately. `CUBERIZE_AI_API_KEY` is optional for local providers. For an
automatic connection at launch, supply it through a process environment or secret
manager. Provider setup never stores the key in a file or database. The model
chooser reads available IDs from the provider /models endpoint, verifies model
changes, and stores favorites in this browser profile. Reasoning-level and
Standard/Faster build choices remain unavailable because provider behavior is
not specified by the board or common to the OpenAI-compatible adapter. Without
a configured provider, the UI reports offline mode: the user's brief is used as
narration and scenes are segmented locally. That path does not claim to have
written or storyboarded with a model.

Assembly renders illustrated document-and-desk scenes locally to H.264/AAC MP4
and a thumbnail using FFmpeg, with optional operating-system speech synthesis.
Short videos are portrait (720 x 1280); long videos are landscape (1280 x 720).
The local renderer does not generate images or animation from a provider. Runs
support stop and review checkpoints. The Analyse workspace accepts up to five
reference videos (150 MB each, 30 minutes total) by upload or direct public HTTPS
media links. It stores media locally, samples three still frames per video, and
uses the configured OpenAI-compatible model for vision only when supported.
Offline or non-vision providers produce a clearly labeled metadata-only result.
YouTube page links, login-gated media, and redirected URLs are not fetched. No
YouTube account linking, upload, or publishing is implemented.

Saved skills are shown as styles. A style can be private or visible to everyone;
only its creator can update the skill attached to it. Routines use the style's
current skill on future runs. Existing videos keep the skill snapshot used when
they were created. “Zach D Films” and “Rick Clips” are names from the board only;
their visual and narrative characteristics are unspecified and user-defined.

The API's local actor identity is a development convenience, not authentication.
Run the server only on loopback for local use; do not expose it to a network as
a multi-user service. There is no production account, authorization, or public
style registry in this prototype.

## Run the full local app

For the native desktop window, backend lifecycle, and Windows packaging, see
[Desktop setup](desktop/README.md). After installing the prerequisites below,
run `npm run desktop` from this folder. The desktop shell starts its own local
backend and keeps application data in the operating system's app-data folder.

Install Node.js 20.19+ (or 22.12+), Python 3.10+, and FFmpeg, with `ffmpeg`
available on `PATH`. Optional narration uses Windows System.Speech on Windows
or eSpeak where installed; otherwise generated scenes contain silence.

```powershell
npm install
npm run build
cd server
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open `http://127.0.0.1:8000`. The server serves the built interface from
`server/app/static`, hosts the API, and stores SQLite data and rendered videos
locally. Set `CUBERIZE_DB_PATH` to choose a different database location.

For frontend development, run the API command above in one terminal, then run
`npm run dev` from the project root in another. Vite proxies `/api` requests to
`http://127.0.0.1:8000`.

Useful checks:

```powershell
npm run lint
npm run build
```

The API documentation is available at `http://127.0.0.1:8000/docs`. Runtime
SQLite data and rendered media are local and ignored by Git. The `X-Actor-Id`
header is a development convenience, not authentication; keep the API bound to
loopback and do not expose it as a multi-user service.

## GitHub and secrets

The intended upstream repository is a **public** repository named `CubeRize`.
Before publishing, make a valid GitHub token available to the local GitHub CLI
through the host's secret manager or the Codex process environment as
`GH_TOKEN` or `GITHUB_TOKEN`. Restart the Codex process after configuring the
secret, then verify it with `gh auth status`. Never paste a token into chat,
source files, `.env` files, logs, commit messages, or build artifacts. If a
credential was exposed, revoke it in GitHub and create a replacement through
the secret manager. The app does not read or store GitHub credentials at
runtime.

## Design and scope notes

The PDF board is a visual reference for screens, controls, arrows, and ordering,
not a complete behavior specification. Its text was exported as outlined Type 3
glyphs without a readable font-family name. The app was already configured for
Inter, so it bundles that font locally rather than relying on a machine-installed
fallback. The exact Figma font cannot be verified from this PDF export.
Exact agent behavior outside configured model stages, reference-analysis fidelity
beyond sampled frames, provider-specific reasoning/build-speed controls,
YouTube linking and publishing, multi-user identity and permissions, and the
observable definitions of the two named styles remain open. Do not treat a
successful local render as publication to YouTube.

## License

CubeRize is released under the MIT License. See [LICENSE](LICENSE).

