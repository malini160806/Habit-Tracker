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
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/lib/db/types'

const TABLE_FOR_ENTITY: Record<SyncEntityType, string> = {
  habit: 'habits',
  task: 'tasks',
  habitCompletion: 'habitCompletions',
  goal: 'goals',
  project: 'projects',
}
const ALL_TABLES = [db.habits, db.tasks, db.habitCompletions, db.goals, db.projects, db.syncQueue] as const;

export interface SyncCycleResult {
  pushed: number
  pulled: number
  conflicts: number
  failed: boolean
  errorMessage?: string
}

/** Applies one remote row as a local upsert/delete. Never clobbers an entity that has a
 *  PENDING outgoing mutation — the newer local edit wins until it has had its turn to push. */
async function applyRemoteEntity(
  userId: string,
  entityType: SyncEntityType,
  entityId: string,
  operation: SyncOperation,
  payload: Record<string, unknown> | null,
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
        await applyRemoteEntity(userId, change.entityType, change.entityId, change.operation, change.payload)
      }
    })
    applied += res.changes.length
    // Cursor only advances after the Dexie writes above have committed successfully.
    await setCursor(userId, res.nextCursor)
    if (!res.hasMore) break
  }
  return applied
}

async function runBootstrap(userId: string, deviceId: string): Promise<void> {
  const meta = await getMetadata(userId)
  let entityType = meta?.bootstrapNextEntityType as SyncEntityType | undefined
  let skip = meta?.bootstrapNextSkip ?? 0
  let cursorHint = meta?.bootstrapCursorHint

  for (;;) {
    const res = await syncApi.bootstrap(deviceId, entityType, skip, 200, cursorHint)
    cursorHint = res.cursor

    await db.transaction('rw', ALL_TABLES, async () => {
      for (const row of res.rows) {
        const entityId = (row as { id: string }).id
        await applyRemoteEntity(userId, res.entityType, entityId, 'UPSERT', row)
      }
    })

    await setBootstrapProgress(userId, {
      cursorHint,
      nextEntityType: res.nextEntityType,
      nextSkip: res.done ? 0 : res.nextSkip,
    })

    if (res.done) break
    entityType = res.nextEntityType ?? undefined
    skip = res.nextSkip
  }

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
    return { pushed: 0, pulled: 0, conflicts: 0, failed: true, errorMessage: err instanceof Error ? err.message : 'sync failed' }
  }
}
