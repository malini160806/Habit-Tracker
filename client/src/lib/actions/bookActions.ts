import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Book } from '../db/types'

export type CreateBookInput = Omit<Book, 'id' | 'createdAt' | 'pagesRead' | 'favoriteQuotes' | 'status'> & { status?: Book['status'] }

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createBook(input: CreateBookInput): Promise<Book> {
  const book: Book = {
    ...input,
    id: createId(),
    pagesRead: 0,
    favoriteQuotes: [],
    status: input.status ?? 'want-to-read',
    createdAt: new Date().toISOString(),
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.books, db.syncQueue], async () => {
      await db.books.add(book)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'book',
        entityId: book.id,
        operation: 'CREATE',
        payload: book as unknown as Record<string, unknown>,
      })
    })
    requestSync('book-create')
  } else {
    await db.books.add(book)
  }
  return book
}

async function pushBookUpdate(id: string, patch: Partial<Book>): Promise<void> {
  const existing = await db.books.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.books, db.syncQueue], async () => {
      await db.books.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'book',
        entityId: id,
        operation: 'UPDATE',
        payload: patch as Record<string, unknown>,
        baseVersion,
      })
    })
    requestSync('book-update')
  } else {
    await db.books.update(id, patch)
  }
}

export async function updateBook(id: string, patch: Partial<Book>): Promise<void> {
  await pushBookUpdate(id, patch)
}

export async function deleteBook(id: string): Promise<void> {
  const existing = await db.books.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.books, db.syncQueue], async () => {
      await db.books.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'book',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('book-delete')
  } else {
    await db.books.delete(id)
  }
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
  await pushBookUpdate(book.id, patch)

  let xpAwarded = 0
  if (pagesDelta > 0) {
    const result = await awardXp(book.userId, XP_REWARDS.readingTarget, 'Reached reading target', 'reading-target', `reading:${book.userId}:${todayKey()}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}
