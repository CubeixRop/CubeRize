# CubeRize API prototype

Small local API scaffold for saved skills/styles, routines, immutable video
snapshots, and typed production-run handoffs. It does not call AI services,
render video, connect to YouTube, or provide production authentication.

## Run locally

From this directory, create a virtual environment, install `requirements.txt`,
then run `uvicorn app.main:app --reload`. The API docs are at `/docs`.

SQLite data is written to `server/cuberize.db` at runtime. Override its location
with `CUBERIZE_DB_PATH`. The local development identity is selected by the
`X-Actor-Id` header and defaults to `local-user`; this is only a prototype
convenience, not an authentication mechanism. Replace it with verified identity
and enforce ownership on every endpoint before exposing the API to a network.

## Prototype boundaries

- “Skill” content is user-supplied text; no style traits are inferred from
  Zach D Films or Rick Clips.
- A style points to its current saved skill. A routine points to a style and
  therefore uses the style's current skill when a future run starts.
- Creating a video copies the skill ID and version into that video's record.
  Replacing the style's skill cannot change that existing video snapshot.
- A style may be private or visible to everyone. Only its creator may change
  visibility or replace its skill. The prototype checks actor IDs but cannot
  establish who sent them.
- Workflow records and stage handoffs are data contracts only. Agent execution,
  retries, cancellation of external jobs, asset generation, editing, and final
  encoding require adapters that are not included here.
