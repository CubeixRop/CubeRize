# CubeRize

CubeRize is an open-source, self-hosted foundation for creating long-form and
short-form YouTube videos through a coordinated agent workflow. The repository
contains a React interface and a small local API prototype. It is not a clone
of any particular commercial product.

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
- Routine setup, "run on its own" options, agent setup, progress views, and
  script/build process views.
- A Videos library with building, done, and all states, plus channel and style
  filtering, new-video creation, fine-tuning/editor entry, and export format
  selection.

The API models styles, saved skills, routines, immutable video snapshots, and
versioned workflow handoffs. Agent execution and media generation are currently
integration boundaries: this repository does not yet call AI providers, create
assets, render video, publish to YouTube, or provide production authentication.
Do not treat the prototype UI or API as evidence that those capabilities are
implemented.

## Run the interface

```powershell
npm install
npm run dev
```

Useful checks:

```powershell
npm run lint
npm run build
```

## Run the local API prototype

The API lives in `server/` and is intentionally separate from the Vite app.

```powershell
cd server
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

The API documentation is available at `http://127.0.0.1:8000/docs`. Runtime
SQLite data is written to `server/cuberize.db`; set `CUBERIZE_DB_PATH` to
override it. `X-Actor-Id` is only a local development convenience and is not
authentication.

## GitHub and secrets

The intended upstream repository is a **public** repository named `CubeRize`.
Use GitHub CLI's browser flow when possible:

```powershell
gh auth login --web
```

For automation, configure a short-lived token in the host's secret manager or
process environment (`GH_TOKEN` or `GITHUB_TOKEN`) before running GitHub
commands. Never paste a token into chat, source files, `.env` files, logs,
commit messages, or build artifacts. If a credential has been exposed, revoke
it in GitHub and create a replacement through the secret manager. The repository
does not read or store GitHub credentials at runtime.

## Design and scope notes

The PDF board is a visual reference for screens and controls, not a complete
behavior specification. Items such as cancellation semantics, exact agent
prompts, rendering providers, export codecs, permissions beyond creator/public
visibility, and the observable definitions of the two named styles remain open
implementation decisions. They must be specified before production use.

## License

CubeRize is released under the MIT License. See [LICENSE](LICENSE).

