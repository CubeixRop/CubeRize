# CubeRize

CubeRize is an open-source, local-first app prototype for making long-form and
short-form videos. It follows the supplied CubeRize design board and uses local
skills as reusable styles. It does not reproduce a commercial product.

## Current scope

The interface follows the supplied CubeRize design board. It includes:

- Home modes for **Make**, **References**, and **Analyse**.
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
- Routine presets for style, format, prompt, and review mode; runs are started
  manually. The board does not define a schedule or cadence, so this prototype
  does not include a scheduler. It also includes agent setup, progress views,
  and script/build process views.
- A Videos library with building, done, and all states, plus channel and style
  filtering, new-video creation, fine-tuning/editor entry, and export format
  selection.

The production workflow has six persisted stages: Script Writer, Storyboard,
Visual Director, Audio Prep, Assembly, and Quality Check. The first three use an
OpenAI-compatible chat-completions endpoint when `CUBERIZE_AI_BASE_URL` and
`CUBERIZE_AI_MODEL` are configured. `CUBERIZE_AI_API_KEY` is optional for local
providers and should be supplied only through a process environment or secret
manager. Provider setup never stores the key in the database. Without a
configured provider, the UI reports offline mode: the user's brief is used as
narration and scenes are segmented locally. That path does not claim to have
written or storyboarded with a model.

Assembly renders illustrated document-and-desk scenes locally to H.264/AAC MP4
and a thumbnail using FFmpeg, with optional operating-system speech synthesis.
Short videos are portrait (720 x 1280); long videos are landscape (1280 x 720).
The local renderer does not generate images or animation from a provider. Runs
support stop and review checkpoints. Reference and Analyse remain design
surfaces; the app does not perform YouTube analysis or upload/publish videos to
YouTube.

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

The PDF board is a visual reference for screens and controls, not a complete
behavior specification. Exact agent prompts and provider integrations, imported
or generated visual assets, multi-user identity and permissions, and the
observable definitions of the two named styles remain open. Do not treat a
successful local render as publication to YouTube.

## License

CubeRize is released under the MIT License. See [LICENSE](LICENSE).

