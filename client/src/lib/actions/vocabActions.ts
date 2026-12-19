import { db } from '../db/db'
import { createId } from '../utils/id'
import { addDays } from 'date-fns'
import type { VocabWord } from '../db/types'

const BOX_INTERVALS_DAYS = [1, 2, 4, 8, 16, 32]

export async function addVocabWord(input: Omit<VocabWord, 'id' | 'learnedAt' | 'masteryLevel' | 'nextReviewAt'>): Promise<VocabWord> {
  const word: VocabWord = {
    ...input,
    id: createId(),
    learnedAt: new Date().toISOString(),
    masteryLevel: 0,
    nextReviewAt: addDays(new Date(), BOX_INTERVALS_DAYS[0]).toISOString().slice(0, 10),
  }
  await db.vocabWords.add(word)
  return word
}

export async function reviewVocabWord(word: VocabWord, remembered: boolean): Promise<void> {
  const nextLevel = remembered ? Math.min(5, word.masteryLevel + 1) : Math.max(0, word.masteryLevel - 1)
  const interval = BOX_INTERVALS_DAYS[nextLevel] ?? BOX_INTERVALS_DAYS[BOX_INTERVALS_DAYS.length - 1]
  await db.vocabWords.update(word.id, {
    masteryLevel: nextLevel,
    lastReviewedAt: new Date().toISOString(),
    nextReviewAt: addDays(new Date(), interval).toISOString().slice(0, 10),
  })
}

export async function deleteVocabWord(id: string): Promise<void> {
  await db.vocabWords.delete(id)
}
