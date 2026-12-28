import { db } from '@/lib/db/db'
import { getMe } from '@/lib/api/authApi'
import * as syncApi from './syncApi'
import {
  getPendingMutations,
  markApplied,
  markFailed,
  markProcessing,
  markRejected,
  recoverAbandonedProcessing,
} from './syncQueue'
import { completeBootstrap, ensureMetadata, getMetadata, setBootstrapProgress, setCursor, setLastAttempt, setLastSuccess } from './syncMetadata'
import { recordConflict } from './syncConflicts'
import { TABLE_FOR_ENTITY } from './syncEntities'
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/lib/db/types'

const ALL_TABLES = [
  db.habits,
  db.tasks,
  db.habitCompletions,
  db.goals,
  db.projects,
  db.journalEntries,
  db.notes,
  db.calendarNotes,
  db.books,
  db.vocabWords,
  db.waterLogs,
  db.sleepLogs,
  db.exerciseLogs,
  db.wellnessLogs,
  db.focusSessions,
  db.dsaProblems,
  db.placementApplications,
  db.freelanceClients,
  db.freelanceProjects,
  db.financeTransactions,
  db.achievements,
  db.visionBoards,
  db.visionCards,
  db.learningTracks,
  db.moduleDefinitions,
  db.moduleRecords,
  db.workspaceSections,
  db.syncQueue,
] as const;

export interface SyncCycleResult {
  pushed: number
  pulled: number
  conflicts: number
  failed: boolean
  errorMessage?: string
}

/** Applies one remote row as a local upsert/delete. Never clobbers an entity that has a
 *  PENDING outgoing mutation — the newer local edit wins until it has had its turn to push.
 *
 *  `celebrate`: fire the unlock toast/confetti for a newly-arrived achievement row —
 *  only from a live pull (something unlocked just now), never from bootstrap (a
 *  device's first-ever sync would otherwise replay every achievement the account has
 *  EVER earned as a fresh celebration). Achievements are server-authoritative and
 *  pull-only (see achievements.ts) — this is the only place a synced account's unlock
 *  ever becomes visible. */
async function applyRemoteEntity(
  userId: string,
  entityType: SyncEntityType,
  entityId: string,
  operation: SyncOperation,
  payload: Record<string, unknown> | null,
  celebrate = false,
): Promise<void> {
  const pendingForThisEntity = await db.syncQueue
    .where('[userId+status]')
    .equals([userId, 'PENDING'])
    .and((i) => i.entityId === entityId)
    .count()
  if (pendingForThisEntity > 0) return

  const table = db.table(TABLE_FOR_ENTITY[entityType])

  if (operation === 'DELETE') {
    // The server keeps a tombstone (SyncChange row) for cross-device propagation and
    // cursor correctness — the client has no need to keep a visible soft-deleted row
    // locally, so a hard local delete here is sufficient and keeps every existing
    // useLiveQuery(() => db.habits...) read path correct with zero changes.
    await table.delete(entityId)
    return
  }
  if (!payload) return

  if (celebrate && entityType === 'achievement') {
    const already = await table.get(entityId)
    if (!already) {
      const { useUiStore } = await import('@/lib/stores/uiStore')
      useUiStore.getState().pushCelebration({ kind: 'achievement', payload: { title: (payload as { title?: string }).title ?? 'Achievement unlocked' } })
      useUiStore.getState().pushCelebration({ kind: 'confetti' })
    }
  }

  const { deletedAt: _deletedAt, ...rest } = payload
  await table.put({ ...rest, id: entityId })
}

async function pullAndApply(userId: string): Promise<number> {
  let applied = 0
  for (;;) {
    const meta = await getMetadata(userId)
    const cursor = meta?.lastCursor ?? 0
    const res = await syncApi.pull(cursor, 200)
    if (res.changes.length === 0) break

    await db.transaction('rw', ALL_TABLES, async () => {
      for (const change of res.changes) {
        await applyRemoteEntity(userId, change.entityType, change.entityId, change.operation, change.payload, true)
      }
    })
    applied += res.changes.length
    // Cursor only advances after the Dexie writes above have committed successfully.
    await setCursor(userId, res.nextCursor)
    if (!res.hasMore) break
  }
  return applied
}

// Matches the de facto browser cap on simultaneous connections per origin
// (6 for HTTP/1.1) — going higher wouldn't actually buy more real parallelism, the
// extra requests would just queue at the network layer. The entity-type count keeps
// growing as modules are added (18 as of Batch C, more to come), so this constant is
// the one knob to retune if bootstrap starts feeling slow again — raising it further
// only helps once/if the API or browser moves to HTTP/2 multiplexing.
const BOOTSTRAP_CONCURRENCY = 6

/** Fully paginates ONE entity type (ignoring the response's `nextEntityType`/`done`
 *  fields, which describe the server's own default global ordering — irrelevant here
 *  since each type is driven independently) until a short page confirms there's nothing
 *  left for it. */
async function bootstrapOneType(deviceId: string, entityType: SyncEntityType, cursorHint: number, userId: string): Promise<void> {
  let skip = 0
  const PAGE_SIZE = 200
  for (;;) {
    const res = await syncApi.bootstrap(deviceId, entityType, skip, PAGE_SIZE, cursorHint)
    await db.transaction('rw', ALL_TABLES, async () => {
      for (const row of res.rows) {
        const entityId = (row as { id: string }).id
        await applyRemoteEntity(userId, entityType, entityId, 'UPSERT', row)
      }
    })
    if (res.rows.length < PAGE_SIZE) break
    skip += res.rows.length
  }
}

/**
 * Bootstraps every synced entity type for a device with no local cursor yet (first
 * login) or a resumed in-progress one. Entity types are independent of each other (no
 * ordering dependency — see SYNC_ARCHITECTURE.md), so rather than one strictly
 * sequential chain of HTTP round trips (which gets slower every time a new module is
 * added — 9+ types at several seconds each against a real database adds up fast on a
 * cold start), a bounded number run concurrently. A crash/reload mid-bootstrap resumes
 * with only the types not yet marked complete, via `bootstrapRemainingTypes`.
 */
async function runBootstrap(userId: string, deviceId: string): Promise<void> {
  const meta = await getMetadata(userId)
  let cursorHint = meta?.bootstrapCursorHint

  // First call (no entityType) just to learn the full type list and pin the snapshot
  // cursor if this is a brand-new bootstrap; its own rows are applied like any other.
  let remaining: SyncEntityType[]
  if (meta?.bootstrapRemainingTypes?.length) {
    remaining = meta.bootstrapRemainingTypes as SyncEntityType[]
  } else {
    const first = await syncApi.bootstrap(deviceId, undefined, 0, 200, cursorHint)
    cursorHint = first.cursor
    await db.transaction('rw', ALL_TABLES, async () => {
      for (const row of first.rows) {
        const entityId = (row as { id: string }).id
        await applyRemoteEntity(userId, first.entityType, entityId, 'UPSERT', row)
      }
    })
    remaining = first.rows.length === 200
      ? first.allEntityTypes // this type may have more pages — bootstrapOneType below re-fetches it from skip 0, idempotent (upserts)
      : first.allEntityTypes.filter((t) => t !== first.entityType)
    await setBootstrapProgress(userId, { cursorHint: cursorHint ?? 0, remainingTypes: remaining })
  }

  const queue = [...remaining]
  const worker = async () => {
    for (;;) {
      const entityType = queue.shift()
      if (!entityType) return
      await bootstrapOneType(deviceId, entityType, cursorHint ?? 0, userId)
      remaining = remaining.filter((t) => t !== entityType)
      await setBootstrapProgress(userId, { cursorHint: cursorHint ?? 0, remainingTypes: remaining })
    }
  }
  await Promise.all(Array.from({ length: Math.min(BOOTSTRAP_CONCURRENCY, queue.length) }, worker))

  await completeBootstrap(userId, cursorHint ?? 0)
}

function toPushPayload(item: SyncQueueItem): syncApi.PushMutation {
  return {
    mutationId: item.mutationId,
    entityType: item.entityType,
    entityId: item.entityId,
    operation: item.operation,
    baseVersion: item.baseVersion,
    payload: item.operation === 'DELETE' ? undefined : item.payload,
  }
}

async function pushPending(userId: string, deviceId: string): Promise<{ pushed: number; conflicts: number }> {
  const BATCH_SIZE = 50
  let pushed = 0
  let conflicts = 0

  for (;;) {
    const batch = await getPendingMutations(userId, BATCH_SIZE)
    if (batch.length === 0) break

    await markProcessing(batch.map((b) => b.mutationId))
    let res: syncApi.PushResponse
    try {
      res = await syncApi.push(deviceId, batch.map(toPushPayload))
    } catch (err) {
      const message = err instanceof Error ? err.message : 'network error'
      for (const item of batch) await markFailed(item.mutationId, message)
      throw err
    }

    for (const a of res.accepted) {
      await markApplied(a.mutationId)
      pushed++
    }
    for (const c of res.conflicts) {
      const original = batch.find((b) => b.mutationId === c.mutationId)
      if (original) {
        await recordConflict({
          userId,
          entityType: original.entityType,
          entityId: c.entityId,
          localVersion: original.baseVersion,
          serverVersion: c.serverVersion,
          localData: original.payload,
          serverData: c.serverData ?? {},
        })
      }
      await markRejected(c.mutationId)
      conflicts++
    }
    for (const r of res.rejected) {
      await markRejected(r.mutationId)
    }

    if (batch.length < BATCH_SIZE) break
  }

  return { pushed, conflicts }
}

/**
 * One full sync cycle, in the order specified: recover abandoned queue items, bootstrap
 * if needed, pull, push, pull again (to catch anything that landed concurrently or as a
 * side effect of our own push), then refresh the lightweight profile fields (xp/level)
 * so cross-device XP shows up without needing a dedicated profile-sync entity this pass.
 */
export async function runSyncCycle(userId: string, deviceId: string): Promise<SyncCycleResult> {
  await ensureMetadata(userId, deviceId)
  await setLastAttempt(userId)
  await recoverAbandonedProcessing(userId)

  try {
    const meta = await getMetadata(userId)
    if (!meta?.bootstrapCompleted) {
      await runBootstrap(userId, deviceId)
    }

    let pulled = await pullAndApply(userId)
    const { pushed, conflicts } = await pushPending(userId, deviceId)
    pulled += await pullAndApply(userId)

    try {
      // Only xp/level are refreshed here — they're the only profile fields the server
      // is genuinely authoritative for this pass (computed from synced habit/task
      // completions). Onboarding/name/preferences are NOT part of the sync queue yet
      // (see SYNC_COVERAGE.md), so blanket-overwriting the whole local profile from the
      // server on every cycle would silently discard local edits to those fields.
      const me = await getMe()
      await db.userProfiles.update(userId, { xp: me.xp, level: me.level })
    } catch {
      /* profile refresh is best-effort — not fatal to the sync cycle */
    }

    await setLastSuccess(userId)
    return { pushed, pulled, conflicts, failed: false }
  } catch (err) {
    // Previously swallowed with no trace anywhere (not even devtools) — the UI showed
    // "Sync failed" via the store, but diagnosing *why* required re-instrumenting from
    // scratch every time. A console log costs nothing and this path is already the
    // unhappy one.
    console.error('[sync] cycle failed:', err)
    return { pushed: 0, pulled: 0, conflicts: 0, failed: true, errorMessage: err instanceof Error ? err.message : 'sync failed' }
  }
}
