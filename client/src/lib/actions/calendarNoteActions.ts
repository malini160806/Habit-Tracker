import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { CalendarNote } from '../db/types'

export type CreateCalendarNoteInput = Pick<CalendarNote, 'userId' | 'date' | 'title'> &
  Partial<Pick<CalendarNote, 'description' | 'time' | 'color' | 'reminder'>>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createCalendarNote(input: CreateCalendarNoteInput): Promise<CalendarNote> {
  const now = new Date().toISOString()
  const note: CalendarNote = {
    ...input,
    id: createId(),
    color: input.color ?? '#B9A0F5',
    pinned: false,
    createdAt: now,
    updatedAt: now,
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.calendarNotes, db.syncQueue], async () => {
      await db.calendarNotes.add(note)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'calendarNote',
        entityId: note.id,
        operation: 'CREATE',
        payload: note as unknown as Record<string, unknown>,
      })
    })
    requestSync('calendar-note-create')
  } else {
    await db.calendarNotes.add(note)
  }
  return note
}

export async function updateCalendarNote(
  id: string,
  patch: Partial<Pick<CalendarNote, 'title' | 'description' | 'date' | 'time' | 'color' | 'reminder' | 'pinned'>>,
): Promise<void> {
  const existing = await db.calendarNotes.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1
  const fullPatch = { ...patch, updatedAt: new Date().toISOString() }

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.calendarNotes, db.syncQueue], async () => {
      await db.calendarNotes.update(id, { ...fullPatch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'calendarNote',
        entityId: id,
        operation: 'UPDATE',
        payload: fullPatch,
        baseVersion,
      })
    })
    requestSync('calendar-note-update')
  } else {
    await db.calendarNotes.update(id, fullPatch)
  }
}

export async function toggleCalendarNotePin(note: CalendarNote): Promise<void> {
  await updateCalendarNote(note.id, { pinned: !note.pinned })
}

export async function moveCalendarNoteToDate(note: CalendarNote, date: string): Promise<void> {
  await updateCalendarNote(note.id, { date })
}

export async function deleteCalendarNote(id: string): Promise<void> {
  const existing = await db.calendarNotes.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.calendarNotes, db.syncQueue], async () => {
      await db.calendarNotes.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'calendarNote',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('calendar-note-delete')
  } else {
    await db.calendarNotes.delete(id)
  }
}

/** Notes for the visible calendar range, keyed off the [userId+date] compound index
 *  so a month view never scans the user's entire note history. */
export function calendarNotesInRange(userId: string, fromKey: string, toKey: string): Promise<CalendarNote[]> {
  return db.calendarNotes
    .where('[userId+date]')
    .between([userId, fromKey], [userId, toKey], true, true)
    .toArray()
}
