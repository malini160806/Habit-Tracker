import { db } from '@/lib/db/db'
import { createId } from '@/lib/utils/id'
import type { LearningMilestone, LearningResource, LearningStatus, LearningTrack } from '@/lib/db/types'

export type NewLearningTopic = Pick<LearningTrack, 'topic'> &
  Partial<Omit<LearningTrack, 'id' | 'userId' | 'topic' | 'createdAt' | 'updatedAt'>>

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
  }
  await db.learningTracks.add(track)
  return id
}

export async function updateLearningTopic(id: string, patch: Partial<LearningTrack>): Promise<void> {
  await db.learningTracks.update(id, { ...patch, updatedAt: new Date().toISOString() })
}

export async function deleteLearningTopic(id: string): Promise<void> {
  await db.learningTracks.delete(id)
}

export async function archiveLearningTopic(id: string, archived: boolean): Promise<void> {
  await db.learningTracks.update(id, { archived, updatedAt: new Date().toISOString() })
}

export async function duplicateLearningTopic(track: LearningTrack, sortOrder: number): Promise<string> {
  const id = createId()
  const now = new Date().toISOString()
  await db.learningTracks.add({
    ...track,
    id,
    topic: `${track.topic} (copy)`,
    pinned: false,
    sortOrder,
    createdAt: now,
    updatedAt: now,
  })
  return id
}

export async function togglePinLearningTopic(id: string, pinned: boolean): Promise<void> {
  await db.learningTracks.update(id, { pinned })
}

export async function reorderLearningTopics(orderedIds: string[]): Promise<void> {
  await Promise.all(orderedIds.map((id, i) => db.learningTracks.update(id, { sortOrder: i })))
}

export async function setLearningStatus(id: string, status: LearningStatus): Promise<void> {
  const progressPct = status === 'completed' || status === 'mastered' ? 100 : status === 'not-started' ? 0 : undefined
  await db.learningTracks.update(id, {
    status,
    ...(progressPct !== undefined ? { progressPct } : {}),
    updatedAt: new Date().toISOString(),
  })
}

export async function setLearningProgress(id: string, progressPct: number): Promise<void> {
  const clamped = Math.max(0, Math.min(100, Math.round(progressPct)))
  await db.learningTracks.update(id, {
    progressPct: clamped,
    status: clamped >= 100 ? 'completed' : clamped > 0 ? 'in-progress' : 'not-started',
    updatedAt: new Date().toISOString(),
  })
}

export async function logLearningMinutes(track: LearningTrack, minutes: number): Promise<void> {
  await db.learningTracks.update(track.id, {
    loggedMinutes: (track.loggedMinutes ?? 0) + minutes,
    updatedAt: new Date().toISOString(),
  })
}

export async function addLearningResource(track: LearningTrack, resource: Omit<LearningResource, 'id'>): Promise<void> {
  const next = [...(track.resources ?? []), { id: createId(), ...resource }]
  await db.learningTracks.update(track.id, { resources: next, updatedAt: new Date().toISOString() })
}

export async function removeLearningResource(track: LearningTrack, resourceId: string): Promise<void> {
  const next = (track.resources ?? []).filter((r) => r.id !== resourceId)
  await db.learningTracks.update(track.id, { resources: next, updatedAt: new Date().toISOString() })
}

/** Toggles a milestone and — only when the topic opted into it — recalculates
 *  progress as the completed fraction of all milestones. Never overrides a
 *  manually-set progress value unless `autoProgressFromMilestones` is true. */
export async function toggleLearningMilestone(track: LearningTrack, milestoneId: string): Promise<void> {
  const milestones = (track.milestones ?? []).map((m) => (m.id === milestoneId ? { ...m, done: !m.done } : m))
  const patch: Partial<LearningTrack> = { milestones, updatedAt: new Date().toISOString() }
  if (track.autoProgressFromMilestones && milestones.length > 0) {
    const pct = Math.round((milestones.filter((m) => m.done).length / milestones.length) * 100)
    patch.progressPct = pct
    patch.status = pct >= 100 ? 'completed' : pct > 0 ? 'in-progress' : 'not-started'
  }
  await db.learningTracks.update(track.id, patch)
}

export async function addLearningMilestone(track: LearningTrack, title: string): Promise<void> {
  const milestone: LearningMilestone = { id: createId(), title: title.trim(), done: false }
  await db.learningTracks.update(track.id, { milestones: [...(track.milestones ?? []), milestone], updatedAt: new Date().toISOString() })
}

export async function removeLearningMilestone(track: LearningTrack, milestoneId: string): Promise<void> {
  await db.learningTracks.update(track.id, {
    milestones: (track.milestones ?? []).filter((m) => m.id !== milestoneId),
    updatedAt: new Date().toISOString(),
  })
}
