import { describe, expect, it, beforeEach } from 'vitest'
import { db } from '@/lib/db/db'
import { summarizeGuestData, migrateGenericGuestData } from './syncApi'
import { getPendingMutations } from '@/lib/sync/syncQueue'

const guestId = 'guest-migration-test'
const accountId = 'account-migration-test'

beforeEach(async () => {
  await db.syncQueue.clear()
  await db.goals.clear()
  await db.journalEntries.clear()
  await db.visionCards.clear()
  await db.visionBoards.clear()
  await db.habits.clear()
  await db.tasks.clear()
  await db.habitCompletions.clear()
})

describe('guest migration — generic modules', () => {
  it('summarizeGuestData counts rows across every generic module, not just habits/tasks', async () => {
    await db.goals.add({ id: 'g1', userId: guestId, title: 'Read more', targetValue: 10, currentValue: 0, unit: 'books', category: 'growth', createdAt: '', version: 1 } as never)
    await db.journalEntries.add({ id: 'j1', userId: guestId, date: '2026-01-01', gratitude: [], goodThings: [], tags: [], prompts: {}, createdAt: '', updatedAt: '', version: 1 } as never)

    const summary = await summarizeGuestData(guestId)
    expect(summary.otherRecords).toBe(2)
    expect(summary.hasData).toBe(true)
  })

  it('migrateGenericGuestData re-owns rows locally and enqueues a CREATE mutation per row', async () => {
    await db.goals.add({ id: 'g1', userId: guestId, title: 'Read more', targetValue: 10, currentValue: 0, unit: 'books', category: 'growth', createdAt: '', version: 1 } as never)

    const result = await migrateGenericGuestData(guestId, accountId)
    expect(result.migrated).toBe(1)

    const goal = await db.goals.get('g1')
    expect(goal?.userId).toBe(accountId)

    const pending = await getPendingMutations(accountId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('goal')
    expect(pending[0].operation).toBe('CREATE')
    expect(pending[0].entityId).toBe('g1')
  })

  it('strips image content from a migrated vision card, same rule as a normal create', async () => {
    await db.visionBoards.add({ id: 'b1', userId: guestId, createdAt: '' } as never)
    await db.visionCards.add({
      id: 'c1', userId: guestId, boardId: 'b1', type: 'image', content: 'data:image/png;base64,HUGE',
      x: 0, y: 0, width: 100, height: 100, rotation: 0, version: 1,
    } as never)

    await migrateGenericGuestData(guestId, accountId)

    const pending = await getPendingMutations(accountId)
    const cardMutation = pending.find((m) => m.entityType === 'visionCard')
    expect(cardMutation?.payload.content).toBeUndefined()

    // Local copy keeps the image — only the pushed payload strips it.
    const localCard = await db.visionCards.get('c1')
    expect(localCard?.content).toBe('data:image/png;base64,HUGE')
  })

  it('is a no-op when the guest has no data in any generic module', async () => {
    const result = await migrateGenericGuestData(guestId, accountId)
    expect(result.migrated).toBe(0)
    expect(await getPendingMutations(accountId)).toHaveLength(0)
  })
})
