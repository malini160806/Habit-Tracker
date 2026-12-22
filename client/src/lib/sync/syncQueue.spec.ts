import { describe, expect, it, beforeEach } from 'vitest'
import { db } from '@/lib/db/db'
import {
  enqueueMutation,
  getPendingMutations,
  countPending,
  countFailed,
  markApplied,
  markFailed,
  markRejected,
  markProcessing,
  retryAllFailed,
  recoverAbandonedProcessing,
} from './syncQueue'
import { tryAcquireLease, renewLease, releaseLease } from './syncMetadata'
import { recordConflict, listPendingConflicts, resolveKeepServer } from './syncConflicts'
import { createGoal, updateGoal, deleteGoal } from '@/lib/actions/goalActions'
import { createProject } from '@/lib/actions/projectActions'

const userId = 'user-sync-tests' // not guest-prefixed — exercises the syncable path

beforeEach(async () => {
  await db.syncQueue.clear()
  await db.syncMetadata.clear()
  await db.syncConflicts.clear()
  await db.goals.clear()
  await db.projects.clear()
})

describe('syncQueue', () => {
  it('enqueues a mutation as PENDING and returns it from getPendingMutations', async () => {
    await enqueueMutation({ userId, deviceId: 'dev-1', entityType: 'habit', entityId: 'h1', operation: 'CREATE', payload: { name: 'x' } })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].status).toBe('PENDING')
    expect(await countPending(userId)).toBe(1)
  })

  it('markApplied removes the item from the queue entirely', async () => {
    await enqueueMutation({ userId, deviceId: 'dev-1', entityType: 'habit', entityId: 'h1', operation: 'CREATE', payload: {} })
    const [item] = await getPendingMutations(userId)
    await markApplied(item.mutationId)
    expect(await countPending(userId)).toBe(0)
  })

  it('markFailed schedules a future retry and is excluded from getPendingMutations until then', async () => {
    await enqueueMutation({ userId, deviceId: 'dev-1', entityType: 'habit', entityId: 'h1', operation: 'CREATE', payload: {} })
    const [item] = await getPendingMutations(userId)
    await markProcessing([item.mutationId])
    await markFailed(item.mutationId, 'network error')

    expect(await countFailed(userId)).toBe(1)
    const stillPending = await getPendingMutations(userId)
    expect(stillPending).toHaveLength(0) // FAILED, not PENDING — won't be picked up again until retried

    const retried = await retryAllFailed(userId)
    expect(retried).toBe(1)
    expect(await countFailed(userId)).toBe(0)
    expect(await countPending(userId)).toBe(1)
  })

  it('markRejected drops the mutation permanently (no retry)', async () => {
    await enqueueMutation({ userId, deviceId: 'dev-1', entityType: 'habit', entityId: 'h1', operation: 'DELETE', payload: {} })
    const [item] = await getPendingMutations(userId)
    await markRejected(item.mutationId)
    expect(await countPending(userId)).toBe(0)
    expect(await countFailed(userId)).toBe(0)
  })

  it('recoverAbandonedProcessing re-arms items stuck in PROCESSING (simulated crash mid-upload)', async () => {
    await enqueueMutation({ userId, deviceId: 'dev-1', entityType: 'habit', entityId: 'h1', operation: 'CREATE', payload: {} })
    const [item] = await getPendingMutations(userId)
    await markProcessing([item.mutationId])
    expect(await countPending(userId)).toBe(0) // now PROCESSING, not PENDING

    const recovered = await recoverAbandonedProcessing(userId)
    expect(recovered).toBe(1)
    expect(await countPending(userId)).toBe(1) // back to PENDING, safe to retry (push is idempotent by mutationId)
  })
})

describe('multi-tab sync lease', () => {
  it('a second tab cannot acquire the lease while the first holds it', async () => {
    const gotA = await tryAcquireLease(userId, 'owner-A', 'dev-1')
    const gotB = await tryAcquireLease(userId, 'owner-B', 'dev-2')
    expect(gotA).toBe(true)
    expect(gotB).toBe(false)
  })

  it('releasing the lease lets another owner acquire it', async () => {
    await tryAcquireLease(userId, 'owner-A', 'dev-1')
    await releaseLease(userId, 'owner-A')
    const gotB = await tryAcquireLease(userId, 'owner-B', 'dev-2')
    expect(gotB).toBe(true)
  })

  it("renewLease is a no-op for an owner that doesn't hold the lease", async () => {
    await tryAcquireLease(userId, 'owner-A', 'dev-1')
    await renewLease(userId, 'owner-B') // should not throw or steal the lease
    const gotB = await tryAcquireLease(userId, 'owner-B', 'dev-2')
    expect(gotB).toBe(false) // owner-A's lease is still held
  })
})

describe('conflict resolution', () => {
  it('resolveKeepServer overwrites the local row with server data and marks the conflict resolved', async () => {
    await db.goals.add({
      id: 'g1', userId, title: 'Old title', category: 'career', timeframe: 'yearly', year: 2027,
      targetValue: 10, currentValue: 0, unit: 'x', startDate: '2027-01-01', deadline: '2027-12-31',
      priority: 'medium', milestones: [], linkedHabitIds: [], archived: false, createdAt: new Date().toISOString(), version: 1,
    })
    await recordConflict({
      userId, entityType: 'goal', entityId: 'g1', localVersion: 1, serverVersion: 2,
      localData: { title: 'Local edit' }, serverData: { id: 'g1', title: 'Server edit' },
    })

    const [conflict] = await listPendingConflicts(userId)
    expect(conflict).toBeDefined()
    await resolveKeepServer(conflict)

    const goal = await db.goals.get('g1')
    expect(goal?.title).toBe('Server edit')
    expect(await listPendingConflicts(userId)).toHaveLength(0)
  })
})

describe('goalActions sync wiring', () => {
  it('createGoal enqueues a CREATE mutation for a non-guest user', async () => {
    const goal = await createGoal({
      userId, title: 'Learn piano', category: 'education', timeframe: 'yearly', year: 2027,
      targetValue: 100, unit: 'hours', startDate: '2027-01-01', deadline: '2027-12-31', priority: 'medium',
    })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('goal')
    expect(pending[0].entityId).toBe(goal.id)
    expect(pending[0].operation).toBe('CREATE')
  })

  it('updateGoal enqueues an UPDATE with the correct baseVersion and bumps the local version', async () => {
    const goal = await createGoal({
      userId, title: 'Read 12 books', category: 'education', timeframe: 'yearly', year: 2027,
      targetValue: 12, unit: 'books', startDate: '2027-01-01', deadline: '2027-12-31', priority: 'medium',
    })
    await updateGoal(goal.id, { title: 'Read 24 books' })

    const updated = await db.goals.get(goal.id)
    expect(updated?.version).toBe(2)

    const pending = await getPendingMutations(userId)
    const updateMutation = pending.find((m) => m.operation === 'UPDATE')
    expect(updateMutation?.baseVersion).toBe(1)
  })

  it('deleteGoal removes the local row and enqueues a DELETE mutation', async () => {
    const goal = await createGoal({
      userId, title: 'Temp goal', category: 'personal-growth', timeframe: 'monthly', year: 2027,
      targetValue: 1, unit: 'x', startDate: '2027-01-01', deadline: '2027-01-31', priority: 'low',
    })
    await deleteGoal(goal.id)
    expect(await db.goals.get(goal.id)).toBeUndefined()
    const pending = await getPendingMutations(userId)
    expect(pending.some((m) => m.operation === 'DELETE' && m.entityId === goal.id)).toBe(true)
  })

  it('does not enqueue anything for a guest user', async () => {
    const guestId = 'guest-abc'
    await createGoal({
      userId: guestId, title: 'Guest goal', category: 'personal-growth', timeframe: 'monthly', year: 2027,
      targetValue: 1, unit: 'x', startDate: '2027-01-01', deadline: '2027-01-31', priority: 'low',
    })
    expect(await countPending(guestId)).toBe(0)
  })
})

describe('projectActions sync wiring', () => {
  it('createProject enqueues a CREATE mutation for a non-guest user', async () => {
    const project = await createProject({ userId, title: 'Side project', color: '#000', status: 'planning' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('project')
    expect(pending[0].entityId).toBe(project.id)
  })
})
