import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { JournalEntry } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

async function getOrCreateTodayEntry(userId: string, date = todayKey()): Promise<{ entry: JournalEntry; isNew: boolean }> {
  const existing = await db.journalEntries.where({ userId, date }).first()
  if (existing) return { entry: existing, isNew: false }
  const now = new Date().toISOString()
  const entry: JournalEntry = {
    id: createId(),
    userId,
    date,
    gratitude: [],
    goodThings: [],
    tags: [],
    prompts: {},
    createdAt: now,
    updatedAt: now,
    version: 1,
  }
  // Not persisted/enqueued yet — upsertTodayJournalField persists the merged (entry +
  // patch) result in a single write so the CREATE mutation sent to the server carries
  // real content instead of an empty placeholder.
  return { entry, isNew: true }
}

function hasSubstantiveContent(e: JournalEntry): boolean {
  return !!(
    e.oneLineMemory?.trim() ||
    e.reflection?.trim() ||
    e.freeWriting?.trim() ||
    e.gratitude.length ||
    e.goodThings.length ||
    Object.values(e.prompts).some((v) => v.trim())
  )
}

export async function upsertTodayJournalField(
  userId: string,
  patch: Partial<Pick<JournalEntry, 'mood' | 'energy' | 'stress' | 'gratitude' | 'goodThings' | 'reflection' | 'oneLineMemory' | 'freeWriting' | 'tags' | 'prompts'>>,
  date = todayKey(),
): Promise<{ entry: JournalEntry; xpAwarded: number }> {
  const { entry: existing, isNew } = await getOrCreateTodayEntry(userId, date)
  const wasSubstantive = isNew ? false : hasSubstantiveContent(existing)
  const baseVersion = existing.version ?? 1
  const merged: JournalEntry = { ...existing, ...patch, updatedAt: new Date().toISOString(), version: isNew ? 1 : baseVersion + 1 }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.journalEntries, db.syncQueue], async () => {
      await db.journalEntries.put(merged)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'journalEntry',
        entityId: merged.id,
        operation: isNew ? 'CREATE' : 'UPDATE',
        payload: isNew ? (merged as unknown as Record<string, unknown>) : (patch as Record<string, unknown>),
        baseVersion: isNew ? undefined : baseVersion,
      })
    })
    requestSync('journal-upsert')
  } else {
    await db.journalEntries.put(merged)
  }

  let xpAwarded = 0
  if (!wasSubstantive && hasSubstantiveContent(merged)) {
    const result = await awardXp(userId, XP_REWARDS.dailyJournal, 'Daily journal entry', 'journal', `journal:${userId}:${date}`)
    xpAwarded = result.awarded ? result.amount : 0
  }

  return { entry: merged, xpAwarded }
}

export async function deleteJournalEntry(id: string): Promise<void> {
  const existing = await db.journalEntries.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.journalEntries, db.syncQueue], async () => {
      await db.journalEntries.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'journalEntry',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('journal-delete')
  } else {
    await db.journalEntries.delete(id)
  }
}
