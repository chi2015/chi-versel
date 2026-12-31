# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm start` — runs `node index.js`. Listens on `process.env.PORT || 5000`.
- `npm test` — runs `node test.js`, but `test.js` does not exist in the repo, so this currently fails.
- Node engine pinned to `24.x` (`package.json#engines`).
- No build, lint, or formatter is configured.

Required environment variables for any DB-touching endpoint:
- `CHI247_STORAGE_DATABASE_URL` — Neon Postgres connection string. Vercel sets it through the Neon Marketplace integration (all its variables start with `CHI247_STORAGE_`).
- `EDIT_PWAD` — gate password posted in request bodies for any mutation (`add`/`edit`/`delete`).

## Architecture

This is a single-process Express app that serves a portfolio of small static "mini-apps" plus three Postgres-backed JSON APIs. Static mounts and pages are in [index.js](index.js); the APIs are in [playlist-api.js](playlist-api.js) and [albums-api.js](albums-api.js), with shared [db.js](db.js) and [validate.js](validate.js). The database structure is in [schema.sql](schema.sql).

### Top-level surface

- `/` and `/chi` render EJS pages from [views/pages](views/) using partials in [views/partials](views/partials/). The `/chi` page is the navigation hub and is fed the link list from [menu.js](menu.js); when adding a new sub-app, update both `menu.js` and the `express.static` mount in `index.js`.
- Each entry in `menu.js` corresponds to a directory mounted as static assets at the matching URL: `albums`, `playlist`, `itunes100`, `bbb`, `citadels`, `m-combinations`, `mafia-random-number`, `mafia-random-card`. These are independent self-contained client apps (vanilla JS, Vue, or React-via-CDN) that the Express server only hosts — they call back into the JSON APIs below.

### JSON APIs

- `POST /api/albums` — `body: { action, ... }`, actions `list` / `delete`. Used by the albums client for read/delete only.
- `POST /api/albums-new` — multipart form (`formidable`). Actions `add` / `edit`.
- `POST /api/playlist` — large switch on `action`: `current`, `latest`, `prev`, `next`, `top100`, `top10artists`, `upload`, `delete`. Reads/writes three tables: `songs`, `playlist`, `bonuses`.
- `GET /api/backup` — called by the `weekly-backup` schedule in `vercel.json` (Tuesdays 5:00 Almaty). Saves all four tables as one `.sql` file in the private Vercel Blob store `chi247-backups`. It is public on purpose: it returns no data and does nothing if the last backup is under 6 days old. To restore, run the file in an empty Postgres database.
- `GET /cool` — returns a `cool-ascii-faces` string. No reason to touch.

### Playlist domain model (important when editing the `/api/playlist` handler)

- The `upload` action parses a plain-text "Playlist" dump split into three blocks A/B/C with fixed sizes/offsets/scores: `A_COUNT=9 A_OFFSET=4 A_SCORE=47`, `B_COUNT=10 B_OFFSET=16 B_SCORE=28`, `C_COUNT=6 C_OFFSET=29 C_SCORE=23`. A leading `*` in a song line marks it as new (sets `songs.date_appear`). The header line at index 1 is parsed by `getPlaylistDate` and expects the format `"Playlist DD Month YYYY"` after a fixed 8-character prefix.
- `top100` and `top10artists` lazily seed a per-year row set into `bonuses` via `check_bonus` (12 rows with month-end cutoffs and a hardcoded bonus schedule). Leap years extend February's cutoff via `isLeapYear`.
- `upload` and `delete` each run in one transaction (`db.transaction`), so a failure saves nothing.
- `songs.artist` and `songs.title` use the `ci` collation: comparing and grouping ignore case and accents ("HAIM" = "Haim"), as the old MySQL database did.
- All request values go into SQL as `$1` placeholders. Keep it that way: never interpolate request data into a query. Ids, dates and years are also format-checked before the query.
- Every mutation (`upload` and `delete` here, plus albums `add`/`edit`/`delete`) goes through `isEditPassword`, which refuses everything when `EDIT_PWAD` is not set. Don't log request bodies: they contain the password.

### Deployment

- [vercel.json](vercel.json) declares a build for `api/index.js`, but the actual entry point is `./index.js` at the repo root and there is no `api/` directory. The Vercel config is stale relative to the current layout — surface this when a deploy is being attempted rather than silently "fixing" one side. The app still runs locally and on Heroku-style platforms via `npm start`.
- The database is Neon Postgres (free plan, sleeps after 5 idle minutes). It was moved from HostGator MySQL in December 2026. To test locally, load `schema.sql` into a local Postgres (with ICU) and set `CHI247_STORAGE_DATABASE_URL`.

### Sub-app conventions

The static sub-apps under `albums/`, `playlist/`, `itunes100/`, etc., are each their own world (different frameworks, different build artifacts checked in directly — e.g. `albums/` ships a CRA `static/` build, `playlist/` ships hand-written Vue 2 + vendored libs). Don't try to unify them. When a change is scoped to one sub-app, stay inside that directory; the only cross-cutting wiring is the static mount + `menu.js` entry.

### App versions (required on every change)

These sub-apps carry a semantic version `X.Y.Z`, shown in their UI:

| App | Version constant | Shown on |
|---|---|---|
| `superfrog/` | `GAME_VERSION` in [superfrog/src/constants.js](superfrog/src/constants.js) | start screen, bottom-right |
| `monopoly-for-one/` | `GAME_VERSION` in [monopoly-for-one/src/constants.js](monopoly-for-one/src/constants.js) | start screen and rules |
| `bbb/` | `BBB_VERSION` in [bbb/game.js](bbb/game.js) | start screen, under the PLAY button |
| `itunes100/` | `APP_VERSION` in [itunes100/main.js](itunes100/main.js) | page footer |

Whenever you change one of these apps, bump its version once for that piece of work, in the same change:
- **Z (patch), minor update:** small fixes and tweaks, e.g. a bug fix, moving a coin, balancing numbers, copy changes.
- **Y (minor), usual update:** new features or noticeable behaviour changes, e.g. new controls, a new level, a new screen. Reset Z to 0.
- **X (major), major update:** big reworks or a new stage or game mode that changes the app as a whole. Reset Y and Z to 0.

Bump the highest level that applies; several changes in one request still get one bump. Also bump the `?v=` cache-buster of every changed JS/CSS file in the app's `index.html` (superfrog's scripts have none). Mention the new version in your reply.
