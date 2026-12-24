import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { PlacementApplication } from '../db/types'

export type CreatePlacementApplicationInput = Omit<PlacementApplication, 'id' | 'createdAt' | 'version'>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createPlacementApplication(input: CreatePlacementApplicationInput): Promise<PlacementApplication> {
  const application: PlacementApplication = {
    ...input,
    id: createId(),
    createdAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.placementApplications, db.syncQueue], async () => {
      await db.placementApplications.add(application)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'placementApplication',
        entityId: application.id,
        operation: 'CREATE',
        payload: application as unknown as Record<string, unknown>,
      })
    })
    requestSync('placement-create')
  } else {
    await db.placementApplications.add(application)
  }
  return application
}

export async function updatePlacementApplication(id: string, patch: Partial<PlacementApplication>): Promise<void> {
  const existing = await db.placementApplications.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.placementApplications, db.syncQueue], async () => {
      await db.placementApplications.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'placementApplication',
        entityId: id,
        operation: 'UPDATE',
        payload: patch as Record<string, unknown>,
        baseVersion,
      })
    })
    requestSync('placement-update')
  } else {
    await db.placementApplications.update(id, patch)
  }
}

export async function deletePlacementApplication(id: string): Promise<void> {
  const existing = await db.placementApplications.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.placementApplications, db.syncQueue], async () => {
      await db.placementApplications.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'placementApplication',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('placement-delete')
  } else {
    await db.placementApplications.delete(id)
  }
}
