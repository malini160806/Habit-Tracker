import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import type { Book } from '../db/types'

export type CreateBookInput = Omit<Book, 'id' | 'createdAt' | 'pagesRead' | 'favoriteQuotes' | 'status'> & { status?: Book['status'] }

export async function createBook(input: CreateBookInput): Promise<Book> {
  const book: Book = {
    ...input,
    id: createId(),
    pagesRead: 0,
    favoriteQuotes: [],
    status: input.status ?? 'want-to-read',
    createdAt: new Date().toISOString(),
  }
  await db.books.add(book)
  return book
}

export async function updateBook(id: string, patch: Partial<Book>): Promise<void> {
  await db.books.update(id, patch)
}

export async function deleteBook(id: string): Promise<void> {
  await db.books.delete(id)
}

export async function logReadingProgress(book: Book, pagesDelta: number): Promise<{ xpAwarded: number }> {
  const newPages = Math.min(book.totalPages, Math.max(0, book.pagesRead + pagesDelta))
  const patch: Partial<Book> = { pagesRead: newPages }
  if (book.status === 'want-to-read') patch.status = 'reading'
  if (!book.startedAt) patch.startedAt = new Date().toISOString()
  if (newPages >= book.totalPages && book.status !== 'completed') {
    patch.status = 'completed'
    patch.completedAt = new Date().toISOString()
  }
  await db.books.update(book.id, patch)

  let xpAwarded = 0
  if (pagesDelta > 0) {
    const result = await awardXp(book.userId, XP_REWARDS.readingTarget, 'Reached reading target', 'reading-target', `reading:${book.userId}:${todayKey()}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}
