import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import type { JournalEntry } from '../db/types'

async function getOrCreateTodayEntry(userId: string, date = todayKey()): Promise<JournalEntry> {
  const existing = await db.journalEntries.where({ userId, date }).first()
  if (existing) return existing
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
  }
  await db.journalEntries.add(entry)
  return entry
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
  const existing = await getOrCreateTodayEntry(userId, date)
  const wasSubstantive = hasSubstantiveContent(existing)
  const merged: JournalEntry = { ...existing, ...patch, updatedAt: new Date().toISOString() }
  await db.journalEntries.put(merged)

  let xpAwarded = 0
  if (!wasSubstantive && hasSubstantiveContent(merged)) {
    const result = await awardXp(userId, XP_REWARDS.dailyJournal, 'Daily journal entry', 'journal', `journal:${userId}:${date}`)
    xpAwarded = result.awarded ? result.amount : 0
  }

  return { entry: merged, xpAwarded }
}

export async function deleteJournalEntry(id: string): Promise<void> {
  await db.journalEntries.delete(id)
}
