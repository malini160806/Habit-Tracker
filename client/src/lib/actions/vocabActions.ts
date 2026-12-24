import { db } from '../db/db'
import { createId } from '../utils/id'
import { addDays } from 'date-fns'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { VocabWord } from '../db/types'

const BOX_INTERVALS_DAYS = [1, 2, 4, 8, 16, 32]

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function addVocabWord(input: Omit<VocabWord, 'id' | 'learnedAt' | 'masteryLevel' | 'nextReviewAt'>): Promise<VocabWord> {
  const word: VocabWord = {
    ...input,
    id: createId(),
    learnedAt: new Date().toISOString(),
    masteryLevel: 0,
    nextReviewAt: addDays(new Date(), BOX_INTERVALS_DAYS[0]).toISOString().slice(0, 10),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.vocabWords, db.syncQueue], async () => {
      await db.vocabWords.add(word)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'vocabWord',
        entityId: word.id,
        operation: 'CREATE',
        payload: word as unknown as Record<string, unknown>,
      })
    })
    requestSync('vocab-create')
  } else {
    await db.vocabWords.add(word)
  }
  return word
}

export async function reviewVocabWord(word: VocabWord, remembered: boolean): Promise<void> {
  const nextLevel = remembered ? Math.min(5, word.masteryLevel + 1) : Math.max(0, word.masteryLevel - 1)
  const interval = BOX_INTERVALS_DAYS[nextLevel] ?? BOX_INTERVALS_DAYS[BOX_INTERVALS_DAYS.length - 1]
  const baseVersion = word.version ?? 1
  const patch = {
    masteryLevel: nextLevel,
    lastReviewedAt: new Date().toISOString(),
    nextReviewAt: addDays(new Date(), interval).toISOString().slice(0, 10),
  }

  if (isSyncable(word.userId)) {
    await db.transaction('rw', [db.vocabWords, db.syncQueue], async () => {
      await db.vocabWords.update(word.id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: word.userId,
        deviceId: getDeviceId(),
        entityType: 'vocabWord',
        entityId: word.id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('vocab-review')
  } else {
    await db.vocabWords.update(word.id, patch)
  }
}

export async function deleteVocabWord(id: string): Promise<void> {
  const existing = await db.vocabWords.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.vocabWords, db.syncQueue], async () => {
      await db.vocabWords.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'vocabWord',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('vocab-delete')
  } else {
    await db.vocabWords.delete(id)
  }
}
