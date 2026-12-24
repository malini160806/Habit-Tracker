import { db } from '../db/db'
import { createId } from '../utils/id'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { VisionBoard, VisionCard } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function ensureVisionBoard(userId: string, existingBoardId: string | undefined): Promise<string> {
  if (existingBoardId) return existingBoardId
  const board: VisionBoard = { id: createId(), userId, name: 'My Vision Board', background: 'var(--color-bg-secondary)', createdAt: new Date().toISOString(), version: 1 }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.visionBoards, db.syncQueue], async () => {
      await db.visionBoards.add(board)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'visionBoard',
        entityId: board.id,
        operation: 'CREATE',
        payload: board as unknown as Record<string, unknown>,
      })
    })
    requestSync('vision-board-create')
  } else {
    await db.visionBoards.add(board)
  }
  return board.id
}

export type CreateVisionCardInput = Omit<VisionCard, 'id' | 'version'>

/** Builds the payload sent to the server for a vision card mutation — an image card's
 *  real base64 content is stripped before it ever leaves this device (the server
 *  rejects/discards it too, as defense in depth, but there is no reason to even
 *  transmit a multi-MB data URL over the wire for a field the server will not keep).
 *  See SYNC_COVERAGE.md "Attachments": no object storage exists yet, so an image's
 *  picture is not recoverable on another device — only its position/size/rotation/
 *  goal-link are. */
function syncPayloadFor(card: Pick<VisionCard, 'type' | 'content'> & Record<string, unknown>): Record<string, unknown> {
  if (card.type === 'image') return { ...card, content: undefined }
  return card
}

export async function createVisionCard(input: CreateVisionCardInput): Promise<VisionCard> {
  const card: VisionCard = { ...input, id: createId(), version: 1 }

  if (isSyncable(input.userId)) {
    await db.transaction('rw', [db.visionCards, db.syncQueue], async () => {
      await db.visionCards.add(card)
      await enqueueMutation({
        userId: input.userId,
        deviceId: getDeviceId(),
        entityType: 'visionCard',
        entityId: card.id,
        operation: 'CREATE',
        payload: syncPayloadFor(card as unknown as Record<string, unknown> & Pick<VisionCard, 'type' | 'content'>),
      })
    })
    requestSync('vision-card-create')
  } else {
    await db.visionCards.add(card)
  }
  return card
}

export async function updateVisionCard(id: string, patch: Partial<VisionCard>): Promise<void> {
  const existing = await db.visionCards.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.visionCards, db.syncQueue], async () => {
      await db.visionCards.update(id, { ...patch, version: baseVersion + 1 })
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'visionCard',
        entityId: id,
        operation: 'UPDATE',
        payload: syncPayloadFor({ ...patch, type: patch.type ?? existing.type, content: patch.content ?? existing.content }),
        baseVersion,
      })
    })
    requestSync('vision-card-update')
  } else {
    await db.visionCards.update(id, patch)
  }
}

export async function deleteVisionCard(id: string): Promise<void> {
  const existing = await db.visionCards.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.visionCards, db.syncQueue], async () => {
      await db.visionCards.delete(id)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'visionCard',
        entityId: id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('vision-card-delete')
  } else {
    await db.visionCards.delete(id)
  }
}
