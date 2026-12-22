import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Project } from '../db/types'

export type CreateProjectInput = Omit<Project, 'id' | 'createdAt' | 'tasks'>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const project: Project = {
    ...input,
    id: createId(),
    tasks: [],
    createdAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.projects, db.syncQueue], async () => {
      await db.projects.add(project)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'project',
        entityId: project.id,
        operation: 'CREATE',
        payload: project as unknown as Record<string, unknown>,
      })
    })
    requestSync('project-create')
  } else {
    await db.projects.add(project)
  }
  return project
}

export async function updateProject(id: string, patch: Partial<Project>): Promise<void> {
  const existing = await db.projects.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.projects, db.syncQueue], async () => {
      await db.projects.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'project',
        entityId: id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('project-update')
  } else {
    await db.projects.update(id, patch)
  }
}

export async function deleteProject(id: string): Promise<void> {
  const existing = await db.projects.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.projects, db.syncQueue], async () => {
      await db.projects.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'project',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('project-delete')
  } else {
    await db.projects.delete(id)
  }
}
