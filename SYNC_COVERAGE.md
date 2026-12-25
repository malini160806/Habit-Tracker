# Synchronization Coverage Matrix

Audited 2026-12-22, before Phase 8 implementation. Source of truth for what
the sync engine covers today. Update this file whenever a module's sync
status changes — do not let it drift from the actual code.

Legend (Implementation status): `done` = built + wired into the sync engine
this phase · `queued-only` = Phase 7 one-time upload exists, no continuous
sync · `backend-ready` = Prisma model + CRUD exist, no sync wiring · `no-backend`
= Prisma model exists, no CRUD controller at all · `no-model` = no Prisma
model exists yet (Dexie-only, nothing to sync to).

| Feature | IndexedDB table | Prisma model | Existing API | Missing backend functionality | Sync strategy | Dependencies | Implementation status | Test status |
|---|---|---|---|---|---|---|---|---|
| Habits | `habits` | `Habit` | `GET/POST /habits`, `PATCH/DELETE /habits/:id`, bulk-import | version/soft-delete columns, push/pull wiring | full push+pull via sync engine | SyncChange, SyncCounter | **done** | unit+live (see SYNC_TEST_REPORT.md) |
| Habit completions | `habitCompletions` | `HabitCompletion` | `POST /habits/:id/completions` (toggle), bulk-import | push/pull wiring (toggle stays as-is per-habit; sync uses UPSERT not toggle) | full push+pull, dedupe by `(habitId,date)` | Habits | **done** | unit+live |
| Tasks | `tasks` | `Task` | full CRUD, bulk-import | version/soft-delete columns, push/pull wiring | full push+pull via sync engine | SyncChange, SyncCounter | **done** | unit+live |
| Goals | `goals` | `Goal` | full CRUD (`GET/POST /goals`, `PATCH/DELETE /goals/:id`) | — | full push+pull via sync engine; major-goal XP (500) computed server-side on the `currentValue >= targetValue` transition, deduped by `goal:<id>`, inside the same transaction as the write | SyncChange, SyncCounter, XpService (now tx-aware) | **done** | unit (client sync-wiring tests); **not live-tested against production** — see SYNC_TEST_REPORT.md |
| Projects | `projects` | `Project` | full CRUD (`GET/POST /projects`, `PATCH/DELETE /projects/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** | unit (client sync-wiring tests); **not live-tested against production** — see SYNC_TEST_REPORT.md |
| Journal | `journalEntries` | `JournalEntry` | full CRUD (`GET/POST /journal`, `PATCH/DELETE /journal/:id`) | — | full push+pull via sync engine; dedup by `(userId,date)` natural key; daily-journal XP (15) on the substantive-content transition, deduped by `journal:<userId>:<date>`; **conflict UI reused as-is (keep-mine/keep-cloud) — satisfies "never silently discard" since both versions stay visible, no auto-merge of free text** | SyncChange, SyncCounter, XpService | **done** (Batch A) | unit (client sync-wiring tests, server build); migration staged, **not yet applied to production** — see PROGRESS.md |
| Notes | `notes` | `Note` | full CRUD (`GET/POST /notes`, `PATCH/DELETE /notes/:id`) | — | full push+pull via sync engine (no XP); same conflict-UI reuse as Journal | SyncChange, SyncCounter | **done** (Batch A) | unit; migration staged, not yet applied |
| Water tracker | `waterLogs` | `WaterLog` | full CRUD (`GET/POST /water`, `DELETE /water/:id`) | — | full push+pull via sync engine; no natural-key dedup (many logs/day by design); water-target XP (20) on crossing the user's daily target, deduped per calendar day | SyncChange, SyncCounter, XpService | **done** (Batch B) | unit; migration staged, **not yet applied to production** |
| Sleep tracker | `sleepLogs` | `SleepLog` | full CRUD (`GET/POST /sleep`, `PATCH/DELETE /sleep/:id`) | — | full push+pull via sync engine; dedup by `(userId,date)` natural key (one log per night) | SyncChange, SyncCounter | **done** (Batch B) | unit; migration staged, not yet applied |
| Exercise/Health | `exerciseLogs` | `ExerciseLog` | full CRUD (`GET/POST /exercise`, `DELETE /exercise/:id`) | — | full push+pull via sync engine; no natural-key dedup (multiple sessions/day); exercise-target XP (25) on crossing 30 min/day, deduped per calendar day | SyncChange, SyncCounter, XpService | **done** (Batch B) | unit; migration staged, not yet applied |
| Wellness (screen time/weight/meditation) | `wellnessLogs` | `WellnessLog` | full CRUD (`GET/POST /wellness`, `PATCH/DELETE /wellness/:id`) | — | full push+pull via sync engine; dedup by `(userId,date)` (one row/day, independent fields updated by separate actions — concurrent edits surface as a version conflict rather than silently merging, matching Journal/Note) | SyncChange, SyncCounter | **done** (Batch B) | unit; migration staged, not yet applied |
| Mood | *(part of journalEntries.mood today — no separate Dexie table)* | `JournalEntry.mood` | tracked with Journal | — | tracked with Journal | Journal | **done** (rides along with Journal) | unit |
| Meditation | *(session logged as a `focusSessions` row with `type:'meditation'`)* | `FocusSession` | tracked with Focus | — | tracked with Focus | Focus | **done** (rides along with Focus) | unit |
| Focus sessions | `focusSessions` | `FocusSession` | full CRUD (`GET/POST /focus`, `PATCH/DELETE /focus/:id`) | — | full push+pull via sync engine; focus-session XP (25) on the `completed` transition for `type:'focus'`, deduped by `focus:<id>` | SyncChange, SyncCounter, XpService | **done** (Batch B) | unit; migration staged, not yet applied |
| Bookshelf | `books` | `Book` | full CRUD (`GET/POST /books`, `PATCH/DELETE /books/:id`) | — | full push+pull via sync engine; reading-target XP (20) on any `pagesRead` increase, deduped per calendar day | SyncChange, SyncCounter, XpService | **done** (Batch A) | unit; migration staged, not yet applied |
| DSA tracker | `dsaProblems` | `DsaProblem` | full CRUD (`GET/POST /dsa`, `PATCH/DELETE /dsa/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** (Batch C) | unit; migration staged, not yet applied |
| Placement tracker | `placementApplications` | `PlacementApplication` | full CRUD (`GET/POST /placement`, `PATCH/DELETE /placement/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** (Batch C) | unit; migration staged, not yet applied |
| Vocabulary/Learning (spaced repetition) | `vocabWords` | `VocabWord` | full CRUD (`GET/POST /vocab`, `PATCH/DELETE /vocab/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** (Batch A) | unit; migration staged, not yet applied |
| Learning tracks (fixed 8 tracks) | `learningTracks` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** | not started |
| Skills tracker | *(part of `userProfiles.skillsToLearn` — no separate table)* | `User.skillsToLearn` | `PATCH /users/me` (exists) | sync wiring for profile field | part of profile sync | Profile sync | backend-ready → not wired | not started |
| Freelance clients | `freelanceClients` | `FreelanceClient` | full CRUD (`GET/POST /freelance/clients`, `PATCH/DELETE /freelance/clients/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** (Batch C) | unit; migration staged, not yet applied |
| Freelance projects | `freelanceProjects` | `FreelanceProject` | full CRUD (`GET/POST /freelance/projects`, `PATCH/DELETE /freelance/projects/:id`) | — | full push+pull via sync engine; the project's handler verifies its `clientId` belongs to the same user and exists before creating/updating — relies on the client enqueueing the client's own CREATE before the project's (same in-order-within-a-batch guarantee used by Habit/HabitCompletion) | SyncChange, SyncCounter, FreelanceClient sync | **done** (Batch C) | unit; migration staged, not yet applied |
| Freelance time entries | `timeEntries` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** — not in the 15-module list for this phase, honestly deferred | not started |
| Finance transactions | `financeTransactions` | `FinanceTransaction` | full CRUD (`GET/POST /finance`, `PATCH/DELETE /finance/:id`) | — | full push+pull via sync engine; **never auto-merge, never dedupe by guess** — the only identity is the exact client-generated id (idempotent replay), never an amount/category/date heuristic | SyncChange, SyncCounter | **done** (Batch D) | unit; migration staged, not yet applied |
| Finance budgets | `financeBudgets` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** — not in the 15-module list for this phase, honestly deferred | not started |
| Vision board cards | `visionCards` | `VisionCard` | full CRUD (`GET/POST /vision-board/cards`, `PATCH/DELETE /vision-board/cards/:id`) | — | full push+pull via sync engine for position/size/rotation/type/goal-link on every card type; **the `content` field (the base64 image data URL) is stripped before it ever leaves the device for an image-type card and is also stripped server-side as defense in depth** — quote/text cards sync their real text content. See §Attachments below: images themselves are NOT recoverable on another device, by design, and this is never claimed otherwise | SyncChange, SyncCounter, VisionBoard sync | **done** (Batch D) — *text/quote cards fully sync; image cards sync everything except the picture* | unit (incl. a test asserting the image-content strip); migration staged, not yet applied |
| Vision boards | `visionBoards` | `VisionBoard` | full CRUD (`GET/POST /vision-board/boards`, `PATCH/DELETE /vision-board/boards/:id`) | — | full push+pull via sync engine (no XP) | SyncChange, SyncCounter | **done** (Batch D) | unit; migration staged, not yet applied |
| XP transactions | `xpTransactions` | `XpTransaction` | implicit via habit/task completion | expose as read-only pull stream (XP itself must stay server-computed, never client-pushed) | **pull-only**, never accept client-authored XP writes; the sync cycle already refreshes `xp`/`level` from `GET /users/me` every cycle (see syncEngine.ts) | Habits/Tasks sync | backend-ready → pull-only not wired as its own entity (achieved via the existing profile refresh instead) | not started |
| Achievements | `achievements` | `Achievement` | `GET /achievements` (read-only) | — | **pull-only, server-authoritative**: `AchievementsService.evaluateAndUnlock` re-evaluates the full rule catalog (ported 1:1 from client/src/lib/achievements.ts) inside the same transaction as every accepted sync-push mutation, and unlocks are delivered to every device via the normal pull/bootstrap path; a client can never push an `achievement` mutation (the handler rejects it outright). The client only still writes locally for guest (non-synced) accounts; a synced account's celebration toast fires when a genuinely new achievement arrives via **pull** (never during bootstrap, to avoid replaying a device's entire history as fresh celebrations on first login) | SyncChange, SyncCounter, every other synced module (stats span habits/tasks/books/focus/journal/goals) | **done** (Batch D) | unit (client guest-path only — the server-side rule evaluation itself has no automated test yet, an honest gap); migration staged, not yet applied |
| Garden / Forest visuals | *(derived from habits + XP, no own table)* | — | — | none needed | **derive client-side from synced Habits/XP — do not duplicate** | Habits, XP | derived, no backend needed | n/a |
| Streaks | *(derived from `habitCompletions`, no own table)* | — | — | none needed | **derive client-side — do not duplicate** | HabitCompletions sync | derived, no backend needed | n/a |
| Levels | *(derived from `User.xp`, already server-computed)* | `User.xp/level` | `GET /users/me` | none | already correct — pulled via profile sync | Profile sync | done (pre-existing) | not started |
| Analytics / dashboard stats | *(derived from multiple tables, no own table)* | — | — | none needed | **derive client-side from synced source tables** | all of the above | derived, no backend needed | n/a |
| Onboarding | *(`userProfiles.onboardingComplete` + fields)* | `User.onboardingComplete` + goal/habit text fields | `PATCH /users/me` (exists) | sync wiring for profile fields | part of profile sync | Profile sync | backend-ready → not wired | not started |
| Settings/preferences | `appSettings` | `Settings` | `PATCH /users/me/settings` (exists) | sync wiring; **merge independent keys, last-write-wins per key, not per row** | push+pull with per-field merge | sync engine | backend-ready → not wired | not started |
| Calendar | *(derived view over Tasks + Habits, no own table)* | — | — | none needed | derived from Tasks/Habits sync | Tasks, Habits | derived, no backend needed | n/a |

## Attachments / binary data audit (§15 requirement)

`visionCards` stores uploaded images as base64 **data URLs directly in
IndexedDB** (`client/src/features/visionboard` — `FileReader` → data URL,
per ARCHITECTURE.md). This must **not** be synced into Postgres as-is:
Neon's free tier and Render's request size limits make multi-MB base64
blobs in a JSON column a real cost/performance risk, and nothing in the
current infra provides object storage. **Decision (unchanged since the
model was added in Batch D): the `VisionCard.content` column exists but is
only ever populated for `type:'quote'`/`type:'text'` cards — an
`image`-type card's `content` is stripped client-side before the sync
payload is built (`visionBoardActions.ts`'s `syncPayloadFor`) and stripped
again server-side as defense in depth (`vision-card.service.ts` /
`vision-card.handler.ts`'s `stripImageContent`), so a multi-MB blob never
reaches Postgres either way.** Position/size/rotation/type/goal-link for
an image card still sync normally — only the picture itself does not, and
is therefore **not recoverable on a second device** until an object-
storage integration (e.g. an S3-compatible bucket) is added. This is
intentionally never claimed otherwise anywhere in the UI or this doc.

## This phase's actual scope

**Habits, Habit Completions, Tasks, Goals, and Projects** have full continuous
push/pull sync wired, build/unit-test verified, **and live-tested against the
production Neon database** (two separate isolated test-account passes — see
SYNC_TEST_REPORT.md for both the original 13-scenario Habits/Tasks matrix and
the 12-scenario Goals/Projects matrix added this pass, including the
migration `20261222120000_goals_projects_sync` now applied to production).

**Journal, Notes, Books, Vocabulary (Batch A), Water, Sleep, Exercise,
Wellness, Focus (Batch B), DSA, Placement, Freelance Clients/Projects
(Batch C), and Finance, Vision Board, Achievements (Batch D)** — all 15
remaining modules from the request — now have the same full backend
(dto/service/controller/module) + sync handler + entity-registry +
client-action wiring as Habits/Goals/Projects, and the whole stack
(server `npm run build` + `npm run test`, client `tsc -b` + `npx vitest
run`, 70/70 client unit tests including sync-wiring assertions for every
new module) builds and unit-tests clean. **All four batches' migrations
have since been applied to production** (user-approved `prisma migrate
deploy`, confirmed via `prisma migrate status` and live bootstrap/push/
pull checks against all 21 entity types) — the `P2022` gap this section
used to describe no longer applies.

The engine remains generic and reusable — extending it to Learning
Tracks / Finance Budgets / Freelance Time Entries (the three sub-rows
explicitly marked `no-model`, outside this phase's 15-module list) would
be the same mechanical, bounded task (see SYNC_ARCHITECTURE.md → "Adding
a new synced module").

## Guest → account migration coverage

Habits, Tasks and Habit Completions migrate via dedicated, XP-aware
`/habits/bulk-import` / `/tasks/bulk-import` / `/habits/completions/
bulk-import` endpoints (predates this phase). **Every other synced
module** (Goals, Projects, Journal, Notes, Books, Vocabulary, Water,
Sleep, Exercise, Wellness, Focus, DSA, Placement, Freelance Clients/
Projects, Finance, Vision Board/Cards) now migrates generically — no new
backend endpoint needed: `migrateGenericGuestData` (`client/src/lib/api/
syncApi.ts`) re-owns each guest-local row to the new account (so it's
visible locally immediately, same as the habit/task path) and enqueues a
normal CREATE mutation through the SAME sync queue every other action
already uses. A mutation that fails to push is retryable the exact same
way any other pending change is (Settings' "Retry failed changes"), not
a bespoke migration-recovery path. Vision Board image cards strip their
image content from the enqueued payload, same rule as a normal image-card
create. `achievement` is intentionally excluded (pull-only, server-
recomputed from the account's own synced data — a guest's local
achievement rows have no server-side equivalent to create). Unit-tested
in `syncApi.guestMigration.spec.ts` (count summary, re-own + enqueue,
image stripping, no-op-when-empty).
