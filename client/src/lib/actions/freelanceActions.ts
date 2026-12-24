import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { FreelanceClient, FreelanceProject } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export type CreateFreelanceClientInput = Omit<FreelanceClient, 'id' | 'createdAt' | 'version'>

export async function createFreelanceClient(input: CreateFreelanceClientInput): Promise<FreelanceClient> {
  const client: FreelanceClient = { ...input, id: createId(), createdAt: new Date().toISOString(), version: 1 }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.freelanceClients, db.syncQueue], async () => {
      await db.freelanceClients.add(client)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'freelanceClient',
        entityId: client.id,
        operation: 'CREATE',
        payload: client as unknown as Record<string, unknown>,
      })
    })
    requestSync('freelance-client-create')
  } else {
    await db.freelanceClients.add(client)
  }
  return client
}

export type CreateFreelanceProjectInput = Omit<FreelanceProject, 'id' | 'createdAt' | 'version'>

export async function createFreelanceProject(input: CreateFreelanceProjectInput): Promise<FreelanceProject> {
  const project: FreelanceProject = { ...input, id: createId(), createdAt: new Date().toISOString(), version: 1 }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.freelanceProjects, db.syncQueue], async () => {
      await db.freelanceProjects.add(project)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'freelanceProject',
        entityId: project.id,
        operation: 'CREATE',
        payload: project as unknown as Record<string, unknown>,
      })
    })
    requestSync('freelance-project-create')
  } else {
    await db.freelanceProjects.add(project)
  }
  return project
}

export async function updateFreelanceProject(id: string, patch: Partial<FreelanceProject>): Promise<void> {
  const existing = await db.freelanceProjects.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.freelanceProjects, db.syncQueue], async () => {
      await db.freelanceProjects.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'freelanceProject',
        entityId: id,
        operation: 'UPDATE',
        payload: patch as Record<string, unknown>,
        baseVersion,
      })
    })
    requestSync('freelance-project-update')
  } else {
    await db.freelanceProjects.update(id, patch)
  }
}

export async function deleteFreelanceProject(id: string): Promise<void> {
  const existing = await db.freelanceProjects.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.freelanceProjects, db.syncQueue], async () => {
      await db.freelanceProjects.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'freelanceProject',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('freelance-project-delete')
  } else {
    await db.freelanceProjects.delete(id)
  }
}
