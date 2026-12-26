import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import { enqueueMutation } from '@/lib/sync/syncQueue'
import { getDeviceId } from '@/lib/sync/deviceId'
import { requestSync } from '@/lib/sync/syncManager'
import type { LearningMilestone, LearningResource, LearningStatus, LearningTrack } from '@/lib/db/types'

export type NewLearningTopic = Pick<LearningTrack, 'topic'> &
  Partial<Omit<LearningTrack, 'id' | 'userId' | 'topic' | 'createdAt' | 'updatedAt' | 'version' | 'deletedAt'>>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-') && !userId.startsWith('demo-')
}

/** Shared write path: applies `patch` to the local Dexie row and, for a syncable
 *  (signed-in, non-guest/demo) account, enqueues the same change as a push mutation
 *  — identical dual-write pattern to notesActions.ts/goalActions.ts etc. Guests and
 *  demo sessions stay purely local, exactly as before. */
async function syncedCreate(track: LearningTrack): Promise<void> {
  if (isSyncable(track.userId)) {
    await db.transaction('rw', [db.learningTracks, db.syncQueue], async () => {
      await db.learningTracks.add(track)
      await enqueueMutation({
        userId: track.userId,
        deviceId: getDeviceId(),
        entityType: 'learningTrack',
        entityId: track.id,
        operation: 'CREATE',
        payload: track as unknown as Record<string, unknown>,
      })
    })
    requestSync('learning-track-create')
  } else {
    await db.learningTracks.add(track)
  }
}

async function syncedPatch(id: string, patch: Partial<LearningTrack>): Promise<void> {
  const existing = await db.learningTracks.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1
  const fullPatch = { ...patch, updatedAt: new Date().toISOString() }

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.learningTracks, db.syncQueue], async () => {
      await db.learningTracks.update(id, { ...fullPatch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'learningTrack',
        entityId: id,
        operation: 'UPDATE',
        payload: fullPatch,
        baseVersion,
      })
    })
    requestSync('learning-track-update')
  } else {
    await db.learningTracks.update(id, fullPatch)
  }
}

/** Creates a brand-new, entirely user-authored learning topic. Never called
 *  automatically — only from the "+ Add Learning Topic" form. */
export async function createLearningTopic(userId: string, input: NewLearningTopic, sortOrder: number): Promise<string> {
  const id = createId()
  const now = new Date().toISOString()
  const track: LearningTrack = {
    id,
    userId,
    topic: input.topic.trim(),
    status: input.status ?? 'not-started',
    progressPct: input.progressPct ?? 0,
    notes: input.notes,
    description: input.description,
    icon: input.icon ?? 'book-open',
    color: input.color ?? '#B9A0F5',
    category: input.category,
    difficulty: input.difficulty,
    startDate: input.startDate,
    targetDate: input.targetDate,
    targetFrequency: input.targetFrequency,
    targetAmount: input.targetAmount,
    resources: input.resources ?? [],
    milestones: input.milestones ?? [],
    autoProgressFromMilestones: input.autoProgressFromMilestones ?? false,
    loggedMinutes: input.loggedMinutes ?? 0,
    archived: false,
    pinned: false,
    sortOrder,
    createdAt: now,
    updatedAt: now,
    version: 1,
  }
  await syncedCreate(track)
  return id
}

export async function updateLearningTopic(id: string, patch: Partial<LearningTrack>): Promise<void> {
  await syncedPatch(id, patch)
}

export async function deleteLearningTopic(id: string): Promise<void> {
  const existing = await db.learningTracks.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.learningTracks, db.syncQueue], async () => {
      await db.learningTracks.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'learningTrack',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('learning-track-delete')
  } else {
    await db.learningTracks.delete(id)
  }
}

export async function archiveLearningTopic(id: string, archived: boolean): Promise<void> {
  await syncedPatch(id, { archived })
}

export async function duplicateLearningTopic(track: LearningTrack, sortOrder: number): Promise<string> {
  const id = createId()
  const now = new Date().toISOString()
  const { version: _v, deletedAt: _d, ...rest } = track
  const copy: LearningTrack = {
    ...rest,
    id,
    topic: `${track.topic} (copy)`,
    pinned: false,
    sortOrder,
    createdAt: now,
    updatedAt: now,
    version: 1,
  }
  await syncedCreate(copy)
  return id
}

export async function togglePinLearningTopic(id: string, pinned: boolean): Promise<void> {
  await syncedPatch(id, { pinned })
}

export async function reorderLearningTopics(orderedIds: string[]): Promise<void> {
  await Promise.all(orderedIds.map((id, i) => syncedPatch(id, { sortOrder: i })))
}

export async function setLearningStatus(id: string, status: LearningStatus): Promise<void> {
  const progressPct = status === 'completed' || status === 'mastered' ? 100 : status === 'not-started' ? 0 : undefined
  await syncedPatch(id, { status, ...(progressPct !== undefined ? { progressPct } : {}) })
}

export async function setLearningProgress(id: string, progressPct: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPct)))
  await syncedPatch(id, {
    progressPct: clamped,
    status: clamped >= 100 ? 'completed' : clamped > 0 ? 'in-progress' : 'not-started',
  })
}

export async function logLearningMinutes(track: LearningTrack, minutes: number): Promise<void> {
  await syncedPatch(track.id, { loggedMinutes: (track.loggedMinutes ?? 0) + minutes })
}

export async function addLearningResource(track: LearningTrack, resource: Omit<LearningResource, 'id'>): Promise<void> {
  const next = [...(track.resources ?? []), { id: createId(), ...resource }]
  await syncedPatch(track.id, { resources: next })
}

export async function removeLearningResource(track: LearningTrack, resourceId: string): Promise<void> {
  const next = (track.resources ?? []).filter((r) => r.id !== resourceId)
  await syncedPatch(track.id, { resources: next })
}

/** Toggles a milestone and — only when the topic opted into it — recalculates
 *  progress as the completed fraction of all milestones. Never overrides a
 *  manually-set progress value unless `autoProgressFromMilestones` is true. */
export async function toggleLearningMilestone(track: LearningTrack, milestoneId: string): Promise<void> {
  const milestones = (track.milestones ?? []).map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m))
  const patch: Partial<LearningTrack> = { milestones }
  if (track.autoProgressFromMilestones && milestones.length > 0) {
    const pct = Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
    patch.progressPct = pct
    patch.status = pct >= 100 ? 'completed' : pct > 0 ? 'in-progress' : 'not-started'
  }
  await syncedPatch(track.id, patch)
}

export async function addLearningMilestone(track: LearningTrack, title: string): Promise<void> {
  const milestone: LearningMilestone = { id: createId(), title: title.trim(), done: false }
  await syncedPatch(track.id, { milestones: [...(track.milestones ?? []), milestone] })
}

export async function removeLearningMilestone(track: LearningTrack, milestoneId: string): Promise<void> {
  await syncedPatch(track.id, { milestones: (track.milestones ?? []).filter((m) => m.id !== milestoneId) })
}
