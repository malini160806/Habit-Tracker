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
| Journal | `journalEntries` | `JournalEntry` | none | full CRUD + conflict UI (free text) | push+pull, **preserve-both on text conflict** (no auto-merge) | sync engine | backend-ready → not wired | not started |
| Notes | `notes` | `Note` | none | full CRUD + conflict UI (free text) | push+pull, preserve-both on text conflict | sync engine | backend-ready → not wired | not started |
| Water tracker | `waterLogs` | `WaterLog` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Sleep tracker | `sleepLogs` | `SleepLog` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Exercise/Health | `exerciseLogs` | `ExerciseLog` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Wellness (screen time/weight/meditation) | `wellnessLogs` | `WellnessLog` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Mood | *(part of journalEntries.mood today — no separate Dexie table)* | `JournalEntry.mood` | none | tracked with Journal | tracked with Journal | Journal | backend-ready → not wired | not started |
| Meditation | *(session logged as a `focusSessions` row with `type:'meditation'`)* | `FocusSession` | none | tracked with Focus | tracked with Focus | Focus | backend-ready → not wired | not started |
| Focus sessions | `focusSessions` | `FocusSession` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Bookshelf | `books` | `Book` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| DSA tracker | `dsaProblems` | `DsaProblem` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Placement tracker | `placementApplications` | `PlacementApplication` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Vocabulary/Learning (spaced repetition) | `vocabWords` | `VocabWord` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Learning tracks (fixed 8 tracks) | `learningTracks` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** | not started |
| Skills tracker | *(part of `userProfiles.skillsToLearn` — no separate table)* | `User.skillsToLearn` | `PATCH /users/me` (exists) | sync wiring for profile field | part of profile sync | Profile sync | backend-ready → not wired | not started |
| Freelance clients | `freelanceClients` | `FreelanceClient` | none | full CRUD + sync wiring | push+pull | sync engine | backend-ready → not wired | not started |
| Freelance projects | `freelanceProjects` | `FreelanceProject` | none | full CRUD + sync wiring; parent-dependency ordering (client before project) | push+pull, respect `dependencyId` | FreelanceClient sync | backend-ready → not wired | not started |
| Freelance time entries | `timeEntries` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** | not started |
| Finance transactions | `financeTransactions` | `FinanceTransaction` | none | full CRUD + sync wiring; **never auto-merge, never dedupe by guess** | push+pull, exact-id dedup only | sync engine | backend-ready → not wired | not started |
| Finance budgets | `financeBudgets` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** | not started |
| Vision board cards | `visionCards` | **none** | none | **new Prisma model required** (and a storage decision for uploaded images — see §Attachments below) | push+pull once modeled; images need object storage, not Postgres | new migration + storage infra decision | **no-model / blocked on storage** | not started |
| Vision boards | `visionBoards` | **none** | none | **new Prisma model required** | push+pull once modeled | new migration | **no-model** | not started |
| XP transactions | `xpTransactions` | `XpTransaction` | implicit via habit/task completion | expose as read-only pull stream (XP itself must stay server-computed, never client-pushed) | **pull-only**, never accept client-authored XP writes | Habits/Tasks sync | backend-ready → pull-only not wired | not started |
| Achievements | `achievements` | `Achievement` | none | server-side achievement evaluation + pull | **pull-only**, server evaluates and creates them | XP sync | backend-ready → not wired | not started |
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
current infra provides object storage. **Decision: Vision Board image
sync is out of scope until an object-storage integration (e.g. S3-
compatible bucket) is added — documented here per the explicit instruction
not to silently upload unlimited base64 into Postgres.** Text/quote/goal-
link vision cards have no such blocker once the model exists.

## This phase's actual scope

**Habits, Habit Completions, Tasks, Goals, and Projects** have full continuous
push/pull sync wired, build/unit-test verified, **and live-tested against the
production Neon database** (two separate isolated test-account passes — see
SYNC_TEST_REPORT.md for both the original 13-scenario Habits/Tasks matrix and
the 12-scenario Goals/Projects matrix added this pass, including the
migration `20261222120000_goals_projects_sync` now applied to production).

Every other row above is honestly marked not-yet-wired — the engine is
generic and reusable, so extending it to the next module is a mechanical,
bounded task (see SYNC_ARCHITECTURE.md → "Adding a new synced module").
