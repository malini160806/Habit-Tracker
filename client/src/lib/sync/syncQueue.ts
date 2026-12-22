import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import type { SyncEntityType, SyncOperation, SyncQueueItem } from '@/lib/db/types'

export interface EnqueueParams {
  userId: string
  deviceId: string
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  payload: Record<string, unknown>
  baseVersion?: number
}

/**
 * Adds a mutation to the persistent sync queue. MUST be called from inside the same
 * Dexie transaction as the actual entity write (include `db.syncQueue` in that
 * transaction's table list) — this is what makes "update IndexedDB + enqueue" one
 * atomic unit: if the transaction aborts, neither the data change nor the queue
 * entry exists.
 */
export async function enqueueMutation(params: EnqueueParams): Promise<void> {
  const now = new Date().toISOString()
  const item: SyncQueueItem = {
    mutationId: createId(),
    userId: params.userId,
    deviceId: params.deviceId,
    entityType: params.entityType,
    entityId: params.entityId,
    operation: params.operation,
    payload: params.payload,
    baseVersion: params.baseVersion,
    status: 'PENDING',
    retryCount: 0,
    createdAt: now,
    updatedAt: now,
  }
  await db.syncQueue.add(item)
}

export async function getPendingMutations(userId: string, limit = 50): Promise<SyncQueueItem[]> {
  const now = Date.now()
  const items = await db.syncQueue
    .where('[userId+status]')
    .equals([userId, 'PENDING'])
    .toArray()
  const due = items.filter((i) => !i.nextRetryAt || new Date(i.nextRetryAt).getTime() <= now)
  due.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  return due.slice(0, limit)
}

export async function countPending(userId: string): Promise<number> {
  return db.syncQueue.where('[userId+status]').equals([userId, 'PENDING']).count()
}

export async function countFailed(userId: string): Promise<number> {
  return db.syncQueue.where('[userId+status]').equals([userId, 'FAILED']).count()
}

/** Server confirmed this mutation applied — nothing left to do locally for the queue. */
export async function markApplied(mutationId: string): Promise<void> {
  await db.syncQueue.delete(mutationId)
}

/** Server permanently rejected this mutation (e.g. not found, deleted) — drop it; retrying
 *  a logically-impossible operation forever would just waste requests. */
export async function markRejected(mutationId: string): Promise<void> {
  await db.syncQueue.delete(mutationId)
}

/** Transient failure (network/5xx) — schedule a retry with exponential backoff + jitter. */
export async function markFailed(mutationId: string, error: string): Promise<void> {
  const item = await db.syncQueue.get(mutationId)
  if (!item) return
  const retryCount = item.retryCount + 1
  const RETRY_CAP = 8
  const baseDelayMs = Math.min(1000 * 2 ** Math.min(retryCount, RETRY_CAP), 5 * 60_000)
  const jitterMs = Math.random() * baseDelayMs * 0.3
  const nextRetryAt = new Date(Date.now() + baseDelayMs + jitterMs).toISOString()
  await db.syncQueue.update(mutationId, {
    status: 'FAILED',
    retryCount,
    nextRetryAt,
    lastError: error,
    updatedAt: new Date().toISOString(),
  })
}

/** User clicked "Retry failed changes" — re-arm failed items for the next cycle immediately. */
export async function retryAllFailed(userId: string): Promise<number> {
  const failed = await db.syncQueue.where('[userId+status]').equals([userId, 'FAILED']).toArray()
  await db.syncQueue.bulkPut(
    failed.map((f) => ({ ...f, status: 'PENDING' as const, nextRetryAt: undefined, updatedAt: new Date().toISOString() })),
  )
  return failed.length
}

/**
 * Recovers queue items left in PROCESSING after an interrupted sync cycle (browser
 * crash/tab killed mid-upload) — safe because the server push is idempotent by
 * mutationId, so simply re-trying a PROCESSING item is never a duplicate.
 */
export async function recoverAbandonedProcessing(userId: string): Promise<number> {
  const stuck = await db.syncQueue.where('userId').equals(userId).and((i) => i.status === 'PROCESSING').toArray()
  if (stuck.length === 0) return 0
  await db.syncQueue.bulkPut(stuck.map((i) => ({ ...i, status: 'PENDING' as const, updatedAt: new Date().toISOString() })))
  return stuck.length
}

export async function markProcessing(mutationIds: string[]): Promise<void> {
  await db.syncQueue.where('mutationId').anyOf(mutationIds).modify({ status: 'PROCESSING' })
}
