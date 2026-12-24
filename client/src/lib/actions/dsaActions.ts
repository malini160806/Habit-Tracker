import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { DsaProblem } from '../db/types'

export type CreateDsaProblemInput = Omit<DsaProblem, 'id' | 'createdAt' | 'version'>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createDsaProblem(input: CreateDsaProblemInput): Promise<DsaProblem> {
  const problem: DsaProblem = {
    ...input,
    id: createId(),
    createdAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.dsaProblems, db.syncQueue], async () => {
      await db.dsaProblems.add(problem)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'dsaProblem',
        entityId: problem.id,
        operation: 'CREATE',
        payload: problem as unknown as Record<string, unknown>,
      })
    })
    requestSync('dsa-create')
  } else {
    await db.dsaProblems.add(problem)
  }
  return problem
}

export async function updateDsaProblem(id: string, patch: Partial<DsaProblem>): Promise<void> {
  const existing = await db.dsaProblems.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.dsaProblems, db.syncQueue], async () => {
      await db.dsaProblems.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'dsaProblem',
        entityId: id,
        operation: 'UPDATE',
        payload: patch as Record<string, unknown>,
        baseVersion,
      })
    })
    requestSync('dsa-update')
  } else {
    await db.dsaProblems.update(id, patch)
  }
}

export async function deleteDsaProblem(id: string): Promise<void> {
  const existing = await db.dsaProblems.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.dsaProblems, db.syncQueue], async () => {
      await db.dsaProblems.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'dsaProblem',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('dsa-delete')
  } else {
    await db.dsaProblems.delete(id)
  }
}
