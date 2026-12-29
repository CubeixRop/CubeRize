# CubeRize

CubeRize is an open-source, local-first desktop app for making long-form and
short-form videos. It follows the supplied CubeRize design board and uses local
skills as reusable styles. It does not reproduce a commercial product.

See [the 0.1.5 release](https://github.com/CubeixRop/CubeRize/releases/tag/v0.1.5)
and [changelog](CHANGELOG.md) for the latest changes and current package
requirements. The Windows release includes its Python service and media tools;
extract the complete archive and open `CubeRize.exe`. Source development uses the
prerequisites below.

## Production engine (source builds)

The React/TypeScript editor calls the local FastAPI service. The service runs
`cuberize-engine` (Rust) for production planning, review boundaries, scene
timing, rendering, final file checks and export processing. The native engine
drives FFmpeg, then examines the MP4 with FFprobe before publication. The
editor shows the recorded engine version, verified dimensions and actual
narrated scene count for new renders. Earlier videos keep their saved results.

Python handles provider and assistant handoffs, sampled-frame vision analysis,
SQLite persistence, scheduling, illustration and OS speech preparation.
Offline and MCP runs do not require a hosted model. The desktop shell is
Electron. See [the engine protocol](engine/README.md) for details and tests.

For development or an agent-assisted update, start with [AGENTS.md](AGENTS.md),
the [current maintenance handoff](docs/maintenance-state.md), and the
[repository map](docs/repository-map.md). Use the tracked Graphify graph before
source exploration; implementation remains with the coordinating agent while
mapping/review subagents stay read-only.

## Current scope

The interface follows the supplied CubeRize design board. It includes:

- Home modes for **Make**, **References**, and **Analyse**. References and Analyse use the same local video inspection workflow, following the board's arrows from collection to analysis canvas to attaching a skill draft.
- Format selection for short-form and long-form videos.
- A searchable, favoritable style picker for saved skill styles. **Zach D
  Films** and **Rick Clips** are requested names, but their characteristics
  are undefined and they are not preloaded as permanent styles; save a skill
  under either name to use it.
- Saved skills displayed as styles. A creator can keep a style private or
  share it with everyone through an importable style file, with no account or
  server. Only the creator can change visibility, export, or update the
  style. Updating replaces the style's skill with another skill; routines that
  use that style read the replacement on future runs, while existing video
  records keep their original style/skill snapshot.
- Routine setup follows the board's six steps: channel label, YouTube connection status, style and format, schedule and idea source, production spaces, and per-agent instructions. Routine runs can be started manually or scheduled by weekday, local time, and daily count. Schedules run while CubeRize is open and collapse missed times to one catch-up run after restart. Only the saved idea list is supported as a schedule source; recording folders and Channel Manager picks remain unavailable.
- A routine workspace matching the later office screenshot: a dotted dark canvas,
  six furnished isometric agent rooms, small robot agents, floating clickable
  room labels, a compact production path, zoom/fullscreen, and a glass activity
  inspector. Room, path, and agent-list controls select the same saved role
  instructions. The toolbar starts the next saved idea; the prompt composer
  starts a video from new direction. Routine/space selection, setup, idea queue,
  schedule state, actual run stages, videos, and review actions remain available.
  Waiting items show their video title and required stage action; failed prompt
  submissions preserve the draft. YouTube remains explicitly unconnected.
- A macOS-inspired sidebar and Settings dialog, with Home navigation and no
  workspace breadcrumbs or account footer. Settings contains AI connection,
  model selection, light/dark/system themes, gradient colors and intensity,
  interface fonts, and an animations switch that also respects reduced motion.
  Appearance is stored in the local database and survives desktop restarts.
- Per-agent effort and thinking choices in routine setup, limited to documented
  options for the selected official provider/model. Unknown gateways use
  Automatic. MCP runs carry a requested preference controlled by the assistant
  host. See [agent modes](docs/agent-modes.md) for the exact distinction.
- A Codex identification mark appears on a room agent when its MCP client reports
  Codex. Generic assistants and offline stages keep the ordinary room agent.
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
changes, and stores favorites in this browser profile. Effort/thinking controls
are available in routine setup for recognized provider/model contracts; unknown
models use Automatic. Standard/Faster build-speed choices remain undefined.
For MCP runs, effort is a preference sent to the assistant host; CubeRize cannot
change the host's runtime controls.
The official Anthropic endpoint uses native Messages requests. Without
a configured provider, the UI reports offline mode: the user's brief is used as
narration and scenes are segmented locally. That path does not claim to have
written or storyboarded with a model.

For assistant-authored runs, a local MCP bridge lets Codex or another supported
assistant host write the first three stages directly into the running desktop
app without a provider base URL or key. Register and reload the host once as
described in [Assistant connection](docs/assistant-connection.md).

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

In **Styles**, choose **Share** on a style you created, then **Share with everyone
& download**. This marks the original as Everyone on the local installation and
downloads a `.cuberize-style.json` file containing the current style and complete
skill instructions. Send that file through your preferred channel. Another
installation uses **Import style file**, reviews the instructions, then chooses
**Import private copy**. Each import creates fresh style and skill IDs owned by
the local user, with a visible origin label from the file. The imported copy can
be updated independently or shared by its new creator. Origin labels are supplied
by the file and are not verified identities. No cloud library, account, automatic
upload, or cross-device synchronization is involved.

Shared files and imported copies cannot be revoked. Making the original private
prevents further exports from that original; it cannot remove copies already
shared. Changes to an original also do not change a previously exported file.
Export includes only names, category, skill instructions and description, and
version/date provenance. It excludes local IDs, owner identifiers, videos,
credentials, files, and routines. Import accepts the version 1 data-only format,
rejects unknown fields and invalid content, and limits files to 256 KB. It does
not run instructions, load referenced files, or fetch links during import.

Routines use their selected style's current skill on future runs. Existing videos
keep the skill snapshot used when they were created. “Zach D Films” and “Rick
Clips” are names from the board only; their visual and narrative characteristics
are unspecified and user-defined.

The API's local actor identity is a development convenience, not authentication.
Run the server only on loopback for local use; do not expose it to a network as
a multi-user service. There is no production account, authorization, or public
style registry in this prototype.

## Run the full local app

For the native desktop window, backend lifecycle, and Windows packaging, see
[Desktop setup](desktop/README.md). After installing the prerequisites below,
run `npm run desktop` from this folder. The desktop shell starts its own local
backend and keeps application data in the operating system's app-data folder.

Install Node.js 22.12+, stable Rust with Cargo, Python 3.12, and FFmpeg, with
both `ffmpeg` and `ffprobe` available on `PATH`. Optional narration uses Windows System.Speech on Windows
or eSpeak where installed; otherwise generated scenes contain silence.

```powershell
npm ci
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
npm run engine:test
```

The API documentation is available at `http://127.0.0.1:8000/docs`. Runtime
SQLite data and rendered media are local and ignored by Git. The `X-Actor-Id`
header is a development convenience, not authentication; keep the API bound to
loopback and do not expose it as a multi-user service.

## GitHub and secrets

The upstream [CubeixRop/CubeRize](https://github.com/CubeixRop/CubeRize) is public.
For maintainers publishing releases, make a valid GitHub token available to the local GitHub CLI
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
beyond sampled frames, unsupported provider/host controls and build-speed modes,
YouTube linking and publishing, multi-user identity and permissions, and the
observable definitions of the two named styles remain open. Do not treat a
successful local render as publication to YouTube.

## License

CubeRize is released under the MIT License. See [LICENSE](LICENSE).


Current patch checks: [v0.1.5 validation](docs/release-validation-0.1.5.md) and [regression review](docs/regression-review-0.1.5.md).
