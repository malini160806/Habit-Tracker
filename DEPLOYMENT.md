# Deployment — Life OS 2027

Backend: Render (`render.yaml`, already configured). Frontend: Vercel (`client/vercel.json`,
already configured). Database: Neon Postgres (pooled endpoint, `pgbouncer=true`).

## Current state (2026-12-25)

- All 4 Batch A-D migrations are **already applied to production** (user-approved
  `prisma migrate deploy`, confirmed via `prisma migrate status`). No migrations are
  currently pending.
- `render.yaml`'s `startCommand` already runs `npx prisma migrate deploy` on every
  deploy — any future migration you commit applies automatically on the next deploy;
  nothing extra to run by hand. Re-running it against an already-applied migration is a
  safe no-op (Prisma skips migrations already recorded in `_prisma_migrations`).
- No separate staging/test database exists — Render's `DATABASE_URL` and this repo's
  local dev `.env` point at the **same** Neon database. Local E2E testing against it
  (no alternative in this sandbox) is why sustained local test runs can transiently
  exhaust the pooler's connection limit (17) — see PROGRESS.md. This is a known,
  accepted limitation, not a deploy-time risk: production traffic alone doesn't
  reproduce it.

## Required environment variables

### Server (Render) — set directly in the Render dashboard, never commit these
| Variable | Notes |
|---|---|
| `DATABASE_URL` | Neon pooled connection string (`sync: false` in render.yaml — set manually, not generated) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | `generateValue: true` — Render generates and persists these; **do not regenerate** on a redeploy (would invalidate every existing session/refresh token) |
| `JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | `15m` / `30d` — already set |
| `CORS_ORIGIN` | Must exactly match the deployed Vercel URL(s), comma-separated if more than one |
| `AI_PROVIDER` | `none` unless an AI feature is wired up |

### Client (Vercel) — Project Settings → Environment Variables
| Variable | Notes |
|---|---|
| `VITE_API_BASE_URL` | The Render backend's public URL (e.g. `https://habit-tracker-api.onrender.com`) — unset means the client runs guest-only/offline (see `client/src/lib/api/client.ts`'s `apiEnabled`) |

## Deployment order

1. **Server first.** Push/merge to the branch Render tracks → Render runs
   `npm ci --include=dev && npx prisma generate && npm run build`, then
   `npx prisma migrate deploy && npm run start:prod`. Watch the Render deploy log for
   the migrate step specifically — a failed migration fails the whole deploy before
   traffic is ever routed to the new instance (Render keeps the previous instance live
   until the new one passes its health check).
2. **Verify the backend is healthy** before deploying the client:
   ```powershell
   curl.exe -s -o NUL -w "health:%{http_code}`n" https://<your-render-url>/health
   ```
3. **Client second.** Push/merge to the branch Vercel tracks (auto-deploys), or trigger
   manually. Vercel's build is `npm run build` (Vite) — confirm `VITE_API_BASE_URL`
   is set for the Production environment specifically, not just Preview.
4. **Smoke test** the deployed pair: register a throwaway account through the real
   deployed client, confirm `/sync/bootstrap` + `/sync/push` + `/sync/pull` all return
   2xx (Network tab), then delete that test account's data if desired.

## Rollback

- **Server**: Render dashboard → the service → "Deploys" tab → pick the last known-good
  deploy → "Redeploy". If the bad deploy included a migration, a plain redeploy of the
  old code does **not** revert the schema — a forward-only additive migration is safe to
  leave in place (the old code simply ignores new columns/tables); only revert the
  schema itself if the migration was destructive, via a new hand-written down-migration
  (never `prisma migrate reset` against production — that drops data).
- **Client**: Vercel dashboard → the project → "Deployments" → pick the last known-good
  deployment → "Promote to Production". Instant, no build required.

## Post-deploy checklist

- [ ] `/health` returns 200
- [ ] `prisma migrate status` shows no pending migrations
- [ ] A fresh register → login → create-habit → sync round trip works end-to-end
  against the real deployed URLs
- [ ] `CORS_ORIGIN` matches the actual deployed client URL (a mismatch here is the most
  common post-deploy breakage — manifests as every API call failing CORS preflight)
- [ ] No secrets committed: `git log -p` the deploy commit for anything matching
  `DATABASE_URL=`, `JWT_.*_SECRET=`, etc. (should be none — these are Render/Vercel
  dashboard-only env vars, never in `.env` files tracked by git)

## Neon pooling note

The connection string already uses the pooled endpoint (`-pooler` host, `pgbouncer=true`)
with a 17-connection limit on the current plan. `PrismaService` is a single `@Global()`
NestJS provider (one `PrismaClient` for the whole process) — verified no connection leak
and no duplicate `PrismaClient` instantiation anywhere in `server/src`. Production
traffic from the deployed app alone is nowhere near this limit; the pressure observed
during this project's development sessions comes specifically from running the full
Playwright E2E suite (two simulated devices × many sequential scenarios) against this
same database with no isolated test instance available — not a production concern. If
production traffic ever does approach the limit, the fix is a paid Neon plan with a
higher connection limit (explicitly out of scope per user instruction — not applied).
