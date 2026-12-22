import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { enqueueMutation } from './syncQueue'
import type { SyncConflictRow, SyncEntityType } from '@/lib/db/types'

const TABLE_FOR_ENTITY: Record<SyncEntityType, string> = {
  habit: 'habits',
  task: 'tasks',
  habitCompletion: 'habitCompletions',
  goal: 'goals',
  project: 'projects',
}

export async function recordConflict(params: {
  userId: string
  entityType: SyncEntityType
  entityId: string
  localVersion?: number
  serverVersion: number
  localData: Record<string, unknown>
  serverData: Record<string, unknown>
}): Promise<void> {
  const row: SyncConflictRow = {
    conflictId: createId(),
    userId: params.userId,
    entityType: params.entityType,
    entityId: params.entityId,
    localVersion: params.localVersion,
    serverVersion: params.serverVersion,
    localData: params.localData,
    serverData: params.serverData,
    createdAt: new Date().toISOString(),
    resolutionStatus: 'PENDING',
  }
  await db.syncConflicts.add(row)
}

export function listPendingConflicts(userId: string) {
  return db.syncConflicts.where('[userId+resolutionStatus]').equals([userId, 'PENDING']).toArray()
}

export function countPendingConflicts(userId: string) {
  return db.syncConflicts.where('[userId+resolutionStatus]').equals([userId, 'PENDING']).count()
}

/** User chose "keep this device's version" — re-push the local data based on the
 *  now-known server version, so the next push is correctly versioned (not another conflict). */
export async function resolveKeepLocal(conflict: SyncConflictRow, deviceId: string): Promise<void> {
  await enqueueMutation({
    userId: conflict.userId,
    deviceId,
    entityType: conflict.entityType,
    entityId: conflict.entityId,
    operation: 'UPDATE',
    payload: conflict.localData,
    baseVersion: conflict.serverVersion,
  })
  await db.syncConflicts.update(conflict.conflictId, { resolutionStatus: 'KEPT_LOCAL' })
}

/** User chose "use cloud version" — overwrite the local row with the server's data directly
 *  (not an outgoing mutation, so it never re-enters the queue). */
export async function resolveKeepServer(conflict: SyncConflictRow): Promise<void> {
  const table = db.table(TABLE_FOR_ENTITY[conflict.entityType])
  await table.put({ ...conflict.serverData, id: conflict.entityId })
  await db.syncConflicts.update(conflict.conflictId, { resolutionStatus: 'KEPT_SERVER' })
}
