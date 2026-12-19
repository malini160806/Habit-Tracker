# Database

Two schemas, deliberately kept in sync field-for-field: Dexie (client,
always active) and Prisma/Postgres (server, active once signed in).

## Client — Dexie / IndexedDB

Defined in `client/src/lib/db/db.ts` (schema) and `types.ts` (domain
types). Database name: `lifeos2027`.

- **v1** — one object store per domain entity (habits, habitCompletions,
  tasks, goals, journalEntries, waterLogs, sleepLogs, exerciseLogs,
  wellnessLogs, books, focusSessions, dsaProblems, placementApplications,
  vocabWords, freelanceClients, freelanceProjects, timeEntries,
  financeTransactions, financeBudgets, visionCards, visionBoards, notes,
  projects, xpTransactions, achievements, userProfiles, appSettings,
  learningTracks). Every user-owned store is indexed on `userId` at
  minimum.
- **v2** — adds compound `[userId+date]` indexes to the stores queried by
  "today" on nearly every page (habitCompletions, waterLogs, sleepLogs,
  exerciseLogs, wellnessLogs, journalEntries), eliminating the linear scans
  Dexie would otherwise warn about.

Key constraints enforced in code (Dexie doesn't have foreign keys):
- `habitCompletions` has a compound unique-by-convention key of
  `(habitId, date)` — `lib/actions/habitActions.ts` always looks up by
  `{habitId, date}` before inserting, so a given habit can only have one
  completion row per day.
- `xpTransactions.sourceId` is the de-duplication key for every XP award
  (see `lib/xp.ts`). It is not a DB-level unique index in Dexie (Dexie
  doesn't enforce uniqueness outside the primary key), so `awardXp` checks
  for an existing row with that `sourceId` before inserting. The Postgres
  side enforces this with a real `@unique` constraint.

## Server — Prisma / PostgreSQL

Defined in `server/prisma/schema.prisma`. Every user-owned table has a
`userId` column, a `@@index([userId])` (or `[userId, date]` where date-
scoped queries are common), and a relation to `User` with
`onDelete: Cascade` so deleting a user cleans up everything.

Notable constraints:
- `HabitCompletion` — `@@unique([habitId, date])`, mirroring the client's
  one-completion-per-day rule at the database level.
- `XpTransaction.sourceId` — `@@unique`, so `XpService.award()` can safely
  rely on a unique-constraint violation (`P2002`) to detect "already
  awarded" even under concurrent requests.
- `JournalEntry` — `@@unique([userId, date])`, one entry per user per day.
- `SleepLog` / `WellnessLog` — `@@unique([userId, date])` for the same
  reason.
- `RefreshToken` — stores a bcrypt **hash** of the token's `jti`, never the
  raw token, with `expiresAt` and a nullable `revokedAt` for rotation/
  revocation.

### Running migrations

```bash
docker compose up -d          # starts Postgres on localhost:5432
cd server
cp ../.env.example .env       # then fill in real secrets
npm run prisma:migrate        # creates and applies the initial migration
npm run start:dev
```

Swagger / OpenAPI docs are served at `http://localhost:3000/docs` once the
server is running.

### Extending the schema to a new domain

1. Add/confirm the Prisma model in `schema.prisma` (most are already
   defined — see DATABASE.md's model list above).
2. `npm run prisma:migrate -- --name add_x`.
3. Add a `src/<domain>/` module following the `habits/` or `tasks/`
   pattern: DTOs with `class-validator` decorators → a service that always
   filters/checks by `userId` → a controller guarded by
   `JwtAccessGuard` → register the module in `app.module.ts`.
