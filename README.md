# Leonida Ledger — GTA VI Completion Tracker

v1.0.13 (build 14). This is an installable PWA for tracking GTA VI. It covers:

- Story missions: 91 main missions, interleaved with optional missions and tasks
- Missables and choices
- Strangers & Freaks and other side strands
- Collectibles, discovery and activities
- The 35-line weighted 100% checklist

Progress is saved on the device. Signing in syncs it across devices.

Data sources: GTABase (100% weights), Dexerto and Dork (mission order), Stealthy Gaming (35-line checklist) and oslink (card sets). The app is fan-made and not affiliated with Rockstar Games.

```
client/   React 19 + TypeScript + Vite PWA (hand-written service worker)
server/   Express + Mongoose API (Vercel serverless or plain Node)
```

## Local development

```bash
# server
cd server
cp .env.example .env        # set MONGODB_URI, CLIENT_ORIGIN=http://localhost:5173
npm install
npm run dev                 # http://localhost:4000

# client
cd client
cp .env.example .env        # VITE_API_URL=http://localhost:4000
npm install
npm run dev                 # http://localhost:5173
```

If `VITE_API_URL` is empty, the client runs in local-only mode. Progress stays in localStorage, and the Export and Import buttons handle backups.

The service worker only registers in production builds. Use `npm run build && npm run preview` to test offline behaviour or installation.

## Deploying on Vercel (two projects, one repo)

| Project | Root Directory | Framework preset | Environment variables |
|---|---|---|---|
| server | `server` | Other | `MONGODB_URI`: Atlas connection string<br>`AUTH_SECRET`: 32+ random characters (`openssl rand -hex 32`); accounts are disabled without it<br>`CLIENT_ORIGIN`: client URL(s), comma-separated, no trailing slash (e.g. `https://leonida-ledger.vercel.app`) |
| client | `client` | Vite | `VITE_API_URL`: server project URL, no trailing slash |

- `server/vercel.json` rewrites every path to `api/index.ts`, which exports the Express app. Health check: `GET /api/health`.
- `client/vercel.json` does three things:
  - Rewrites SPA routes to `index.html`.
  - Serves `sw.js` with `no-cache`, so updates propagate.
  - Marks `/assets/*` as immutable.
- `VITE_API_URL` is inlined at build time, so redeploy the client after changing it.
- If `CLIENT_ORIGIN` is empty, the server allows any origin. Set it in production.
- In MongoDB Atlas Network Access, allow `0.0.0.0/0`. Vercel functions have no fixed IPs.

## API

| Method | Path | Behaviour |
|---|---|---|
| GET | `/api/progress/me` | Bearer token required. Returns `200 {profileId, checked[], counts{}, choices{}, updatedAt}` for the signed-in account, or `404` if nothing is saved yet. |
| PUT | `/api/progress/me` | Bearer token required. Upserts the account's progress. Returns `409 {error, progress}` if the stored `updatedAt` is newer. |

Sync is last-write-wins, based on the client timestamp.

The client behaves as follows:

- Edits are saved locally right away and pushed to the server after about 1 s.
- When the tab regains focus or the network comes back online, the client compares its copy with the server's and the newer one is kept.
- On a `409`, the client switches to the server's copy.
- Syncing needs a sign-in. Guests stay local. Signing in on another device loads the account's progress.

## Accounts (shared with the RDR2 guide)

- Accounts live in the same MongoDB `users` collection as the RDR2 guide, so one email and password works on both apps. Each app keeps its own session. Signing in on one does not sign you in on the other.
- Point `MONGODB_URI` at the same database as the RDR2 server (same database name). The GTA VI server declares only `email`, `name` and `passwordHash` and never touches the RDR2 fields (`checked`, `progressUpdatedAt`). It does not create indexes on `users`; the RDR2 server owns them.
- Passwords are hashed with bcrypt (cost 12, 72-character cap), identical to the RDR2 guide. GTA VI sessions are signed tokens (`AUTH_SECRET`) sent as a Bearer header and valid for 30 days.
- Each account is linked to a storage key in its own collection, `gta6profiles` (`userId`, `profileId`); progress documents in `progresses` are stored under that key. Users never see or enter it. The first sign-in on a device adopts that device's pre-account key when it is free, so progress saved earlier carries over. An RDR2-only account gets its link the first time it signs in here.
- Signing in on another device loads the account's progress (the server copy wins over local progress on that device). Signing out keeps progress on the device.
- Auth routes are rate limited to 20 requests per 15 minutes per client (per serverless instance, as in RDR2).

| Method | Path | Behaviour |
|---|---|---|
| POST | `/api/auth/signup` | `{email, password, name?, profileId?}` returns `201 {token, user}`, or `409` if the email exists (including from RDR2). |
| POST | `/api/auth/login` | `{email, password, profileId?}` returns `{token, user}`, or `401`. |
| GET | `/api/auth/me` | Requires `Authorization: Bearer <token>`. Returns `{user}`. |

## Versioning

The `version` and `build` fields in `client/package.json` and `server/package.json` are the source of truth. The client shows `v{version} · build {build}` (injected via `__APP_VERSION__`). Each release also invalidates the service-worker cache through the `?v=` query on registration.

## Data model notes (`client/src/data/gta6.ts`)

- Item ids are stable slugs. Renaming a mission changes its id and orphans saved progress, so keep the old `name` slug or migrate ids before renaming.
- Shared item objects appear in both Story and Side. Totals are de-duplicated by id.
- 100% lines (`pc-*`) either read another counter's value through `ref`, or are computed (`derivedFrom`) from the main missions or the card sets.
