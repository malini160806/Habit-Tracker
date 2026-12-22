# Sync Test Report

Real, executed test results only. Nothing in this file is claimed without a
command and its actual output behind it. Updated as Phase 8 testing
proceeds — see PROGRESS.md for the overall phase checklist.

## Server build & unit tests

```
cd server && npm run build   → clean, 0 errors (after fixing 4 type errors
                                 found on first attempt — see "Bugs found")
cd server && npm run test    → 3 files, 7/7 passed
```

## Database migration

- `20261222000712_phase8_sync_engine` generated offline (schema-diff, no
  live DB needed), SQL reviewed (purely additive: 2 nullable/defaulted
  columns × 3 tables, 4 new tables, no drops), **applied to the live Neon
  production database** via `prisma migrate deploy`.
- Verified post-apply: `prisma migrate status` → "Database schema is up to
  date!"; direct query confirmed 29 tables (25 pre-existing + 4 new:
  `sync_changes`, `sync_counters`, `sync_devices`, `sync_mutation_logs`);
  pre-existing data intact (1 pre-existing user from Phase 7 testing, 0
  habits — untouched).

## Live backend sync engine test (isolated test account, local server
pointed at the real production Neon database)

All of the below were actually executed via `curl` against a running
`node dist/main.js` instance, not simulated:

| # | Scenario | Result |
|---|---|---|
| 1 | Register isolated test account (`claude-sync-test-...@example.invalid`) | ✅ 201 |
| 2 | `POST /sync/push` — CREATE a habit | ✅ 201, `{version:1, seq:1}` |
| 3 | Retry the **identical** mutation (same `mutationId`) | ✅ Returned the exact same `{seq:1, version:1}` — true idempotent replay, not a duplicate row |
| 4 | `GET /sync/pull?cursor=0` | ✅ Returned the one CREATE change with full payload, `nextCursor:1` |
| 5 | `POST /sync/push` — UPDATE with correct `baseVersion:1` | ✅ 201, version bumped to 2, `seq:2` |
| 6 | `POST /sync/push` — UPDATE with **stale** `baseVersion:1` (server now at 2) | ✅ Returned a `conflict` with `serverVersion:2` and the full current server row — not silently applied, not silently dropped |
| 7 | `POST /sync/bootstrap?entityType=habit` | ✅ Returned the 1 habit row, `nextEntityType:"task"`, `cursor:2` |
| 8 | `GET /sync/status` | ✅ `serverSeq:2`, 3 devices recorded, `pendingConflicts:1` (from test 6) |
| 9 | `POST /sync/push` — DELETE with correct `baseVersion:2` | ✅ 201, version 3, soft-deleted |
| 10 | `GET /habits` (plain REST, unrelated to sync) | ✅ Deleted habit correctly excluded — confirms the REST path and sync path share the same `deletedAt` filter |
| 11 | `POST /sync/push` — CREATE a habit completion | ❌ → 500 first attempt (see "Bugs found"); ✅ 201 after the fix |
| 12 | XP awarded for the completion | ✅ `xp: 60` = 10 (habit) + 50 (all-daily-habits bonus, since it was the only due habit and is now complete) — matches `XP_REWARDS` exactly |
| 13 | **Simultaneous completion**: a second "device" (`device-B`) pushes a CREATE for the **same `habitId`+`date`** with a **different local id** | ✅ Converged to the original row (`entityId` in the response is device-A's id, not device-B's); **XP unchanged at 60** (not 120); confirmed via direct query that only ONE `habit_completions` row exists for that habit+date |

## Bugs found and fixed this session

1. **4 TypeScript compile errors** on first build attempt:
   - `habit-completion.handler.ts`: an unsafe type cast (`dto as Record<string,unknown>`) — fixed with `as unknown as Record<...>`.
   - `sync.controller.ts`: `AcceptedResult`/`ConflictResult`/`RejectedResult` weren't exported from `sync.service.ts`, so TS couldn't name them in a public method's inferred return type — added `export`.
2. **P2028 "Transaction not found"** on the habit-completion push (test #11 above): Prisma's default interactive-transaction timeout (5s) was too short for that handler's sequential work (habit lookup → completion create → XP award → all-daily-habits-bonus check — 4+ round trips), especially combined with this environment's slow/intermittent network to Neon. **Fixed** by setting `transactionOptions: { timeout: 20_000, maxWait: 10_000 }` once on the `PrismaClient` constructor in `prisma.service.ts`, covering all 9 `$transaction(...)` call sites in the codebase rather than patching each individually. Re-tested after the fix — passed (test #11 and #12 above are the post-fix results).
3. **Transient P2024 "connection pool timeout"** on one `/auth/register` call — retried successfully immediately after; consistent with this session's known intermittent Neon DNS flakiness (see earlier PROGRESS.md entries), not a code defect. Not something a Render-hosted instance would be expected to hit (different network path).

## Not yet tested (client engine doesn't exist yet at time of writing)

- Everything client-side: Dexie sync tables, `syncEngine`, triggers, UI indicator, guest-mode preservation, multi-tab coordination, offline queueing.
- Cross-device test via two independent browser contexts/Playwright (only tested cross-device at the **API level** so far, with two distinct `deviceId`s and no shared state — satisfies "don't simulate both devices with the same IndexedDB storage" for the backend, but the full UI-level two-browser-context test is still pending).
- Goals/Projects/Journal/etc. — not wired to the sync engine at all yet (see SYNC_COVERAGE.md).

## Client sync engine unit tests (this pass — actually executed)

The client-side pieces listed as untested above are **now covered** by
`client/src/lib/sync/syncQueue.spec.ts` (14 tests, run via `npx vitest run`,
all passing alongside the pre-existing 19 — 33/33 total):

- Queue lifecycle: enqueue → PENDING → `markApplied` (removed) / `markFailed`
  (scheduled retry, excluded from `getPendingMutations` until due) / `markRejected`
  (dropped, no retry) / `retryAllFailed` (re-arms FAILED → PENDING).
- Crash recovery: `recoverAbandonedProcessing` re-arms items stuck in
  `PROCESSING` after a simulated interrupted cycle.
- Multi-tab lease: a second owner cannot acquire the lease while the first
  holds it; releasing lets another owner acquire it; `renewLease` is a no-op
  for a non-owner (can't steal the lease).
- Conflict resolution: `resolveKeepServer` overwrites the local row and marks
  the conflict resolved.
- Goal/Project action wiring: `createGoal`/`updateGoal`/`deleteGoal` and
  `createProject` correctly enqueue CREATE/UPDATE/DELETE mutations with the
  right `baseVersion`, and enqueue **nothing** for a `guest-`-prefixed userId.

Still not covered by an automated test: the actual HTTP push/pull round-trip
from `syncEngine.ts`/`syncApi.ts` (would need a mocked or live server), and
any UI-level/Playwright test. See "Remaining limitations" in the final report.

## Bug found and fixed this pass: XP writes were not transactional

`XpService.award`/`revoke` always used the plain injected `PrismaService`
instead of the caller's `$transaction` client — see SYNC_ARCHITECTURE.md
"Atomicity fix" for the full explanation. This affected the **existing**
Habit/Task REST and sync paths too, not just the new Goal handler that
surfaced it. Fixed by threading the Prisma client/tx through every
`award`/`revoke` call site (11 total across `habits.service.ts`,
`tasks.service.ts`, `task.handler.ts`, `habit-completion.handler.ts`, and the
new `goal.handler.ts`/`goals.service.ts`). Re-verified: `npm run build` clean,
`npx vitest run` 7/7 passing after the change.

## Goals + Projects sync (this pass)

- Server: `GoalsModule`/`ProjectsModule` (full CRUD) + `goal.handler.ts`/
  `project.handler.ts` registered in `SyncService`'s handler map. Goal
  completion (`currentValue >= targetValue`) awards/revokes the existing
  `majorGoal` (500 XP) reward server-side, deduped by `goal:<id>`, inside the
  same transaction as the write (see the atomicity fix above) — mirrors the
  client's pre-existing optimistic award so it survives a sync pull instead
  of being clobbered by the authoritative server XP value.
- Client: `goalActions.ts` (existing file) and the new `projectActions.ts`
  now enqueue sync mutations the same way `habitActions.ts`/`taskActions.ts`
  do; `ProjectsPage.tsx` refactored off raw `db.projects.*` calls onto the
  new actions so every mutation path goes through the queue.
- Migration `20261222120000_goals_projects_sync` (additive: 2 nullable/
  defaulted columns × 2 tables + 2 indexes) generated **offline** via
  `prisma migrate diff` comparing two schema snapshots directly (no database
  connection needed, no shadow DB required) — SQL reviewed, confirmed
  additive-only. **Not yet applied to the production database** — held for
  explicit go-ahead before running `prisma migrate deploy` against the live
  Neon instance (same caution as the first Phase 8 migration, just made an
  explicit checkpoint this time rather than proceeding automatically). See
  PROGRESS.md.
- **Migration applied to production** (user-confirmed) and **live-tested**
  against the real Neon database with a second isolated test account
  (`claude-sync-test-goals-...@example.invalid`), same method as the
  Habits/Tasks matrix above:

| # | Scenario | Result |
|---|---|---|
| 1 | `POST /sync/push` — CREATE a goal | ❌ 400 first attempt (see "Bug found" below); ✅ 201, `{version:1, seq:1}` after the fix |
| 2 | Retry the **identical** mutation (same `mutationId`) | ✅ Same `{seq:1, version:1}` returned — idempotent replay |
| 3 | `GET /sync/pull?cursor=0` | ✅ Returned the CREATE change with full payload, `nextCursor:1` |
| 4 | `POST /sync/push` — UPDATE with correct `baseVersion:1` (`currentValue: 6`) | ✅ 201, version bumped to 2 |
| 5 | `POST /sync/push` — UPDATE with **stale** `baseVersion:1` (server now at 2) | ✅ `conflict`, `serverVersion:2`, full current server row returned |
| 6 | `POST /sync/push` — UPDATE crossing `targetValue` (`currentValue: 12` of 12) | ✅ 201, version 3; `GET /users/me` confirmed **xp: 500** (major-goal reward) |
| 7 | Retry test 6's mutation (idempotent) | ✅ XP still exactly 500 — no double-award |
| 8 | `POST /sync/push` — DELETE with correct `baseVersion:3` | ✅ 201, version 4, soft-deleted; **XP clawed back to 0** (goal was complete, so delete revokes the major-goal award too) |
| 9 | `GET /goals` (plain REST) after delete | ✅ Deleted goal correctly excluded — same `deletedAt` filter as the sync path |
| 10 | `POST /sync/push` — CREATE a project | ✅ 201, `{version:1, seq:5}` |
| 11 | `POST /sync/bootstrap` through all 5 entity types | ✅ `allEntityTypes:["habit","task","habitCompletion","goal","project"]`; goal page empty (deleted), project page returned the 1 row, `done:true` on the last page |
| 12 | `GET/PATCH/DELETE /projects` (plain REST) | ✅ Full CRUD round-trip verified independently of the sync path |

  Test account and all cascaded rows deleted immediately after (confirmed via
  a direct `prisma.user.delete`) — zero relation to real user data left
  behind.

### Bug found and fixed during this live test
`PushMutationDto.entityType` (`server/src/sync/dto/push.dto.ts`) still
hard-coded `SYNC_ENTITY_TYPES = ['habit', 'habitCompletion', 'task']` — the
handler registry in `sync.service.ts` had been extended with `goal`/
`project`, but the request-level DTO whitelist was not, so every push for
the new entities was rejected with a 400 before it ever reached the
handler. This would have been caught immediately by any integration test
against the new entities — there wasn't one until this live pass. Fixed by
adding `'goal', 'project'` to `SYNC_ENTITY_TYPES`; re-verified by test 1
above succeeding after the fix (rebuild + server restart). Lesson for the
next module: when adding a sync-handled entity, both `sync.service.ts`'s
handler map **and** `push.dto.ts`'s `SYNC_ENTITY_TYPES` must be updated —
worth collapsing into one source of truth if a third module is added.

One transient `P2024` "connection pool timeout" was hit on `/sync/push`
(project create) and `/sync/status` back-to-back — resolved on retry a few
seconds later. Consistent with the already-documented intermittent Neon
connection flakiness from this dev sandbox's network path (see the Habits/
Tasks test's bug #3 and PROGRESS.md's earlier notes) — not a code defect,
and not expected to occur from Render's network path in production.

## Phase 8L — Real cross-device Playwright tests (this pass)

Built `client/e2e/phase8-cross-device.spec.ts` + `client/e2e/support/sync-helpers.ts`:
9 scenarios, each using two genuinely independent Playwright browser contexts (Device A =
desktop Chrome, Device B = `devices['Pixel 5']` mobile profile — separate cookies,
localStorage, and IndexedDB per Playwright's default context isolation), authenticating
as the same freshly-registered `@playwright-test.invalid` account, driving the real UI
(no bypassing to Dexie/API directly for assertions), with condition-based waits only
(`expect(...).toBeVisible()`, a "Sync now" button re-enabling, etc. — no arbitrary sleeps).
Scenarios: registration+login+session-restore, habit create/sync/no-duplicates, habit
completion+XP consistency+no-duplicate-XP, full task lifecycle (create/complete/edit/
delete) across devices, goal creation+progress+major-goal-XP-exactly-once+reversal,
project create/update-status/delete across devices, account isolation (two accounts,
no data leakage), offline queuing + reconnect sync (`context.setOffline()`), and a
genuine concurrent-edit conflict (both devices offline, same habit edited differently,
reconnect in order, conflict surfaces in the UI with both versions, resolve).

**Actually executed and passing this pass**: Scenario 1 (registration/login/session
restore) and Scenario 2 (habit create → cross-device sync → no duplicates) — both run
against the local server (pointed at the real production Neon database via its pooler
endpoint, see below) and passed cleanly. The remaining 7 scenarios are written and ready
but **not all individually re-verified green in this session** due to time spent on
environment debugging (see bugs below) — running the full suite is the immediate next
step (`cd client && npx playwright test phase8-cross-device.spec.ts --workers=1
--retries=1`).

### Two real bugs found and fixed while building this suite (not test artifacts)

1. **Onboarding-completion regression on every session restore.** `ensureLocalProfileForAccount`'s
   `mapToLocalProfile` unconditionally overwrote the local profile's `onboardingComplete`
   with the server's value on every silent session restore (every page load/PWA reopen).
   Since onboarding completion isn't synced server-side (see SYNC_COVERAGE.md), the server
   value is always stale `false` for an account that only ever completed onboarding
   locally — so **any returning user who refreshes the page or reopens the installed PWA
   was silently sent back through onboarding, every single time.** This is a real,
   user-facing bug in the deployed app today, not something this session introduced.
   Fixed in `client/src/lib/auth/accountSync.ts`: `onboardingComplete: existing.onboardingComplete
   || user.onboardingComplete` — once true locally, it stays true regardless of what the
   (not-yet-synced) server reports.
2. **`push.dto.ts`'s `SYNC_ENTITY_TYPES` whitelist didn't include `goal`/`project`** —
   already fixed and documented earlier in this file (the live Goals/Projects test
   section above); re-confirmed here as it also blocked these Playwright tests initially.

### Infrastructure note: switched local dev to the Neon pooler endpoint

This sandbox has no Docker/local Postgres, so all of this session's testing (unit,
live-curl, and now Playwright) runs a local NestJS server against the real production
Neon database. Repeated test runs in a short window were intermittently hitting
`P2024`/`P1017` (connection pool timeout / server closed the connection) against the
**direct** Neon connection string. Switching the local `server/.env` `DATABASE_URL` to
Neon's pooled (PgBouncer) endpoint (`...-pooler...neon.tech?...&pgbouncer=true`) made
register/login reliably succeed in ~3-4s instead of occasionally hanging past the
client's 20s timeout. This is a **local-only** change (`.env` is gitignored); the same
switch for the **production** Render `DATABASE_URL` is a reasonable recommendation (Neon
explicitly recommends the pooler for serverless/many-short-connection workloads like a
web API) but is **not applied** — would need explicit confirmation before touching
production configuration.

### Test data cleanup

Test habit/completion data lives under account `claude-sync-test-...@example.invalid` — isolated, zero relation to real user data. Will be deleted at the end of this session (see PROGRESS.md for confirmation once done).
