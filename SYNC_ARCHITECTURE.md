# Sync Architecture (Phase 8)

Design record for the continuous cross-device sync engine. Read this
before touching `server/src/sync/` or `client/src/lib/sync/`.

## Why not timestamps or a plain auto-increment id for the cursor

Postgres serial/bigserial values are allocated at `nextval()` time, not at
commit time. Two concurrent transactions can get sequence values 100 and
101, and 101 can **commit before** 100 (100 might be slow, retrying, or
roll back). A pull query `WHERE seq > cursor ORDER BY seq` that already
advanced its cursor to 101 would **permanently miss** 100 once it finally
commits — there's no "going back" in an incremental cursor model. Wall-
clock timestamps have the identical problem plus clock skew. This is
exactly the failure mode the request calls out, and it's real.

## The fix: a transactionally-serialized per-user counter

`SyncCounter` is one row per user: `{ userId, value }`.

Every mutation that needs a sequence number does, **inside the same
Prisma transaction as the business write**:

```ts
const counter = await tx.syncCounter.update({
  where: { userId },
  data: { value: { increment: 1 } },
})
// counter.value is this change's seq
```

An `UPDATE` takes a row lock immediately (not at commit). A second
concurrent transaction for the **same user** trying to increment the same
counter row blocks until the first transaction commits or rolls back. So:

- If tx A gets seq 100 and tx B (same user) gets seq 101, B's `UPDATE`
  could only have started executing after A released the lock — meaning
  **A had already committed or rolled back** before B's increment even
  happened. There is no way for 101 to be visible (committed) while 100
  is still in flight, because 100 was *forced* to finish first to let the
  lock go.
- If A rolls back, its increment rolls back too — no gap, 100 is reused
  by whoever acquires the lock next.

Net effect: for a given user, `seq` is strictly increasing **and matches
true commit order**, with no gaps on success. A pull query
`WHERE userId = X AND seq > cursor ORDER BY seq ASC` can never "miss" a
row the way a plain serial column could, because by the time any seq N is
visible to a reader, every seq < N for that user has already committed.

This only serializes writes *per user* (one row lock per user), not
globally — acceptable and in fact desirable: different users' mutations
never contend with each other.

## Data model additions (additive only)

- `version Int @default(1)` added to `Habit`, `Task`, `HabitCompletion` —
  incremented on every update, used for optimistic-concurrency checks on
  push (`baseVersion` mismatch → conflict) and included in pull payloads.
- `deletedAt DateTime?` added to the same three models — soft delete /
  tombstone. Existing `findAll`/`findMany` queries get a `deletedAt: null`
  filter added; nothing is ever hard-deleted by the sync path (existing
  `DELETE /habits/:id` and `DELETE /tasks/:id` endpoints are updated to
  soft-delete + emit a SyncChange, so both the REST CRUD path and the
  sync push path converge on one deletion mechanism).
- `SyncChange` (new) — append-only changelog: `{ id, userId, seq, entityType,
  entityId, operation, version, payload, createdAt }`. One row per applied
  mutation (create/update/delete), the only thing `/sync/pull` reads from.
  `@@unique([userId, seq])`, `@@index([userId, entityType])`.
- `SyncCounter` (new) — `{ userId @id, value }`, see above.
- `SyncMutationLog` (new) — `{ mutationId @id, userId, entityType, entityId,
  status, resultSnapshot Json?, createdAt }`. Keyed by the **client**-
  generated `mutationId` (UUID) so a retried push of the same mutation is
  detected and replayed from the stored result instead of re-executed —
  true idempotency, not just "ignore duplicates".
- `SyncDevice` (new) — `{ id (deviceId, client-generated), userId, lastSeenAt,
  createdAt }`. Lightweight, used by `/sync/status` and bootstrap.

No existing column, table, or relation is removed or renamed. The
existing initial migration is untouched; this is a second, additive
migration.

## Entity payload validation (no raw passthrough)

`/sync/push` never accepts an arbitrary model name or raw SQL. `entityType`
is a fixed enum (`'habit' | 'habitCompletion' | 'task'` this phase), each
mapped to its own class-validator DTO (the existing `CreateHabitDto` /
`UpdateHabitDto` / `CreateTaskDto` shapes, reused) via a handler registry
(`server/src/sync/handlers/`) — adding a new synced entity means adding one
handler, not touching the push/pull control flow.

## Push algorithm (`POST /sync/push`)

Per mutation, in one Prisma transaction:
1. `SyncMutationLog.findUnique({ mutationId })` — if present, return the
   stored result verbatim (idempotent replay). No re-execution, ever.
2. Resolve the handler for `entityType`; validate `payload` against its DTO
   (`whitelist` — unknown/protected fields like `id`, `userId` inside the
   payload body are stripped/ignored, ownership and `userId` always come
   from the authenticated request, never the client).
3. For `UPDATE`/`DELETE`: load the current row scoped to `userId` (ownership
   enforced by the `WHERE` clause itself, not an app-level check after the
   fact — a row that doesn't belong to the caller simply doesn't match and
   is reported `rejected`, never leaked). Compare `baseVersion` to the
   row's actual `version`. Mismatch → **conflict** (row is NOT modified;
   response includes the server's current version + data so the client
   can resolve).
4. Apply the write, `version: { increment: 1 }` (or set to 1 on create),
   `deletedAt` set for DELETE. Any XP side-effect reuses the existing
   `XpService.award/revoke` (already deduped by `sourceId` — untouched).
5. Increment `SyncCounter`, insert one `SyncChange` row.
6. Insert `SyncMutationLog` with the result snapshot.
7. Commit. One mutation = one transaction = one atomic unit covering the
   business write, version bump, XP, change-log entry, and the dedup
   record — exactly the "committed atomically" requirement.

Mutations in a batch are applied **sequentially in the order received**
(not parallel) so that a later mutation in the same batch that depends on
an earlier one (e.g., a completion for a habit created earlier in the same
batch) sees it — this is the `dependencyId` ordering guarantee, achieved
by simple in-order processing rather than a separate dependency graph
(sufficient for this phase's 3 entity types; revisit if a future module
needs cross-batch dependency chains).

## Pull algorithm (`GET /sync/pull`)

`SELECT * FROM SyncChange WHERE userId = X AND seq > cursor ORDER BY seq ASC LIMIT boundedBatch`.
`nextCursor` = the last row's `seq` (or the request's own cursor, unchanged,
if the page was empty). The client **only** persists `nextCursor` locally
after it has committed the corresponding Dexie writes in the same
transaction — so a crash between "received the page" and "wrote it
locally" simply re-requests the same page next time (cursor not yet
advanced client-side). Deleted entities appear as ordinary `SyncChange`
rows with `operation: 'DELETE'`; the client applies them as a soft local
tombstone (filters the row out of normal queries rather than hard-deleting,
mirroring the server).

## Bootstrap (`POST /sync/bootstrap`)

For a device with no local cursor (first login) or an expired one (the
server does not currently expire cursors by policy — `SyncChange` is kept
indefinitely this phase, see "Tombstone retention" below): read
`SyncCounter.value` for the user **once, up front** — that becomes the
returned cursor. Then paginate the current (non-deleted) rows of each
synced entity type independently. Any write that happens concurrently
during bootstrap gets a seq > the captured cursor and simply shows up
through a normal `/sync/pull` afterward — safe by construction, no
locking needed across the whole bootstrap call. Bootstrap never touches
or deletes existing local (including guest) data; the client only adds/
upserts by server id.

**Client-side concurrency (Batch A, 2026-12-23):** each entity type's
pagination is independent of every other type's (the server's own
`nextEntityType` field just describes one convenient default ordering,
not a real dependency), so `runBootstrap` in `syncEngine.ts` no longer
walks all types as one strictly sequential chain of HTTP round trips —
that got slower every time a module was added (9+ types at several
seconds each against a real database is a genuinely slow cold start).
Instead: one call with no `entityType` learns the full type list and
pins the snapshot cursor, then up to `BOOTSTRAP_CONCURRENCY` (4) types
are paginated concurrently via `bootstrapOneType` (each ignores the
response's `nextEntityType`/`done` fields and just pages itself to
completion). Progress persists as `bootstrapRemainingTypes` (a list, not
a single pointer) so a crash/reload mid-bootstrap resumes with only the
types not yet fully applied, re-fetched from scratch (idempotent —
`applyRemoteEntity` always upserts).

## Tombstone retention

`SyncChange` rows are kept indefinitely this phase (no pruning job) —
acceptable at this data volume (single-user hobby-scale rows), and it
means cursors never truly "expire": a pull with an old cursor just
replays a long but correct history. If retention pruning is added later,
a device whose cursor predates the prune point must be detected (missing
expected `seq` continuity) and forced through `/sync/bootstrap` again —
not implemented yet since nothing prunes today.

## Conflict handling this phase

- Habits/Tasks: version mismatch → row written to client-side
  `syncConflicts` (Dexie) with both versions; a minimal resolution modal
  (keep mine / use cloud) in Settings → Account & Cloud Sync. No silent
  auto-merge of full records (text fields are never auto-merged — only
  truly independent field-level changes would be safe to merge
  automatically, and this phase keeps the simpler, safer "ask" behavior
  rather than a partial-merge heuristic that could hide a real conflict).
- Habit completions: never "conflict" in the version sense — they're
  upserted by the natural `(habitId, date)` key, so two devices completing
  the same habit/date converge to one row (first write wins at the DB
  unique constraint; the loser's push gets a harmless `rejected` with
  reason "already completed", not an error toast).
- Tasks: completion uses an explicit `completed: boolean` field in the
  push payload (not a toggle), so a retried or reordered push can never
  flip a task back to incomplete by accident — satisfies "use explicit
  completion state instead of retrying a toggle."

## Client sync engine

`client/src/lib/sync/` — `syncEngine.ts` orchestrates one `runSync()` cycle
per the 12-step order in the request; `syncQueue.ts` wraps Dexie writes to
the new `syncQueue` table; `syncManager.ts` owns triggers/debounce/lock;
`syncMetadata.ts` reads/writes `syncMetadata`; `syncConflicts.ts` reads/
writes `syncConflicts` and exposes the resolution actions; `syncTriggers.ts`
wires `online`/`visibilitychange`/`focus` events plus a `BroadcastChannel`
so only one tab per account runs a cycle at a time (others wait for its
result); `syncApi.ts` is the typed wrapper around `/sync/*`.

Multi-tab lock: a lease row in `syncMetadata` (`leaseOwner`, `leaseExpiresAt`,
short TTL e.g. 20s, renewed while running) — a tab takes the lease only if
none exists or it's expired; other tabs skip their own cycle and just wait
for the `BroadcastChannel` "sync-complete" message, then read the (now
updated) Dexie state. This is the "account-specific synchronization lock"
and "multiple browser tabs" requirement without introducing any new
infrastructure.

## Atomicity fix: XP writes now participate in the caller's transaction

Found while wiring Goals' server-computed major-goal XP: `XpService.award`/`revoke`
previously always wrote through the plain injected `PrismaService` (`this.prisma`),
**even when called from inside a handler's `$transaction(async (tx) => ...)`**. That
meant the XP transaction row + user XP/level update committed immediately and
independently of the surrounding business-write transaction — exactly the kind of
non-atomic XP side-effect §8B/§8C call out as a requirement to avoid. It existed
in the pre-Phase-8 `HabitsService`/`TasksService` REST paths too, not just the sync
handlers. Fixed by making every `XpService` method take the Prisma client/tx as an
explicit first argument (`award(client, userId, ...)` / `revoke(client, userId,
...)`); every call site now passes the same `tx` the enclosing `$transaction`
callback received (or `this.prisma` for the handful of call sites with no
surrounding transaction, e.g. the bulk-import loops). No call site was missed —
confirmed by `tsc` (removing the implicit default forces every caller to pass one
explicitly, so a forgotten call site is a compile error, not a silent bug).

## Adding a new synced module (for continuation)

1. Add `version`/`deletedAt` to its Prisma model (migration).
2. Add a handler in `server/src/sync/handlers/<entity>.handler.ts`
   implementing `{ apply(tx, userId, op, payload, baseVersion) }`.
3. Register it in `sync.service.ts`'s handler map.
4. Add the Dexie action's write to go through `syncQueue.enqueue()`.
5. Add it to the bootstrap entity list.
6. Update SYNC_COVERAGE.md's row for that module.

No change to `/sync/push`, `/sync/pull`, `/sync/bootstrap` control flow is
needed — this is the "mechanical, bounded" extension path.
