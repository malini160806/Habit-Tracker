import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { Note } from '../db/types'

export type CreateNoteInput = Pick<Note, 'userId' | 'title' | 'content'>

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function createNote(input: CreateNoteInput): Promise<Note> {
  const now = new Date().toISOString()
  const note: Note = {
    ...input,
    id: createId(),
    tags: [],
    pinned: false,
    createdAt: now,
    updatedAt: now,
    version: 1,
  }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.notes, db.syncQueue], async () => {
      await db.notes.add(note)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'note',
        entityId: note.id,
        operation: 'CREATE',
        payload: note as unknown as Record<string, unknown>,
      })
    })
    requestSync('note-create')
  } else {
    await db.notes.add(note)
  }
  return note
}

export async function updateNote(id: string, patch: Partial<Pick<Note, 'title' | 'content' | 'tags' | 'pinned'>>): Promise<void> {
  const existing = await db.notes.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1
  const fullPatch = { ...patch, updatedAt: new Date().toISOString() }

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.notes, db.syncQueue], async () => {
      await db.notes.update(id, { ...fullPatch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'note',
        entityId: id,
        operation: 'UPDATE',
        payload: fullPatch,
        baseVersion,
      })
    })
    requestSync('note-update')
  } else {
    await db.notes.update(id, fullPatch)
  }
}

export async function toggleNotePin(note: Note): Promise<void> {
  await updateNote(note.id, { pinned: !note.pinned })
}

export async function deleteNote(id: string): Promise<void> {
  const existing = await db.notes.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.notes, db.syncQueue], async () => {
      await db.notes.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'note',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('note-delete')
  } else {
    await db.notes.delete(id)
  }
}
