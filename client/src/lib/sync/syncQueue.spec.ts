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
import { upsertTodayJournalField, deleteJournalEntry } from '@/lib/actions/journalActions'
import { createNote, updateNote, deleteNote } from '@/lib/actions/notesActions'
import { createCalendarNote, updateCalendarNote, deleteCalendarNote, toggleCalendarNotePin, moveCalendarNoteToDate, calendarNotesInRange } from '@/lib/actions/calendarNoteActions'
import { createBook, updateBook } from '@/lib/actions/bookActions'
import { addVocabWord, reviewVocabWord } from '@/lib/actions/vocabActions'
import { logWater, removeLastWaterLog } from '@/lib/actions/waterActions'
import { logSleep, logExercise, logScreenTime, logWeight } from '@/lib/actions/wellnessActions'
import { startFocusSession, pauseFocusSession } from '@/lib/actions/focusActions'
import { createDsaProblem, updateDsaProblem } from '@/lib/actions/dsaActions'
import { createPlacementApplication, updatePlacementApplication } from '@/lib/actions/placementActions'
import { createFreelanceClient, createFreelanceProject, updateFreelanceProject } from '@/lib/actions/freelanceActions'
import { createFinanceTransaction, deleteFinanceTransaction } from '@/lib/actions/financeActions'
import { ensureVisionBoard, createVisionCard, updateVisionCard } from '@/lib/actions/visionBoardActions'

const userId = 'user-sync-tests' // not guest-prefixed — exercises the syncable path

beforeEach(async () => {
  await db.syncQueue.clear()
  await db.syncMetadata.clear()
  await db.syncConflicts.clear()
  await db.goals.clear()
  await db.projects.clear()
  await db.journalEntries.clear()
  await db.notes.clear()
  await db.calendarNotes.clear()
  await db.books.clear()
  await db.vocabWords.clear()
  await db.waterLogs.clear()
  await db.sleepLogs.clear()
  await db.exerciseLogs.clear()
  await db.wellnessLogs.clear()
  await db.dsaProblems.clear()
  await db.placementApplications.clear()
  await db.freelanceClients.clear()
  await db.freelanceProjects.clear()
  await db.financeTransactions.clear()
  await db.visionBoards.clear()
  await db.visionCards.clear()
  await db.focusSessions.clear()
  await db.habits.clear()
  await db.habitCompletions.clear()
  await db.userProfiles.clear()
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

describe('calendarNoteActions sync wiring', () => {
  it('createCalendarNote enqueues a CREATE mutation for a non-guest user', async () => {
    const note = await createCalendarNote({ userId, date: '2026-03-10', title: 'Dentist appointment' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('calendarNote')
    expect(pending[0].entityId).toBe(note.id)
    expect(pending[0].operation).toBe('CREATE')
    expect(note.color).toBe('#B9A0F5') // default color when none supplied
    expect(note.pinned).toBe(false)
  })

  it('updateCalendarNote enqueues an UPDATE with the correct baseVersion and bumps the local version', async () => {
    const note = await createCalendarNote({ userId, date: '2026-03-10', title: 'Draft title' })
    await updateCalendarNote(note.id, { title: 'Final title' })

    const updated = await db.calendarNotes.get(note.id)
    expect(updated?.title).toBe('Final title')
    expect(updated?.version).toBe(2)

    const pending = await getPendingMutations(userId)
    const updateMutation = pending.find((m) => m.operation === 'UPDATE')
    expect(updateMutation?.baseVersion).toBe(1)
  })

  it('toggleCalendarNotePin flips the pinned flag', async () => {
    const note = await createCalendarNote({ userId, date: '2026-03-10', title: 'Pin me' })
    await toggleCalendarNotePin(note)
    expect((await db.calendarNotes.get(note.id))?.pinned).toBe(true)
    const rePinned = await db.calendarNotes.get(note.id)
    await toggleCalendarNotePin(rePinned!)
    expect((await db.calendarNotes.get(note.id))?.pinned).toBe(false)
  })

  it('moveCalendarNoteToDate changes only the date field, preserving the note', async () => {
    const note = await createCalendarNote({ userId, date: '2026-03-10', title: 'Reschedule me' })
    await moveCalendarNoteToDate(note, '2026-03-15')
    const moved = await db.calendarNotes.get(note.id)
    expect(moved?.date).toBe('2026-03-15')
    expect(moved?.title).toBe('Reschedule me')
  })

  it('deleteCalendarNote removes the local row and enqueues a DELETE mutation', async () => {
    const note = await createCalendarNote({ userId, date: '2026-03-10', title: 'Temp note' })
    await deleteCalendarNote(note.id)
    expect(await db.calendarNotes.get(note.id)).toBeUndefined()
    const pending = await getPendingMutations(userId)
    expect(pending.some((m) => m.operation === 'DELETE' && m.entityId === note.id)).toBe(true)
  })

  it('does not enqueue anything for a guest user', async () => {
    const guestId = 'guest-cal-notes'
    await createCalendarNote({ userId: guestId, date: '2026-03-10', title: 'Guest note' })
    expect(await countPending(guestId)).toBe(0)
  })

  it('calendarNotesInRange only returns notes whose date falls within [from, to]', async () => {
    await createCalendarNote({ userId, date: '2026-02-28', title: 'Before range' })
    const inRangeA = await createCalendarNote({ userId, date: '2026-03-01', title: 'Start of range' })
    const inRangeB = await createCalendarNote({ userId, date: '2026-03-15', title: 'Mid range' })
    await createCalendarNote({ userId, date: '2026-04-01', title: 'After range' })

    const result = await calendarNotesInRange(userId, '2026-03-01', '2026-03-31')
    const ids = result.map((n) => n.id).sort()
    expect(ids).toEqual([inRangeA.id, inRangeB.id].sort())
  })

  it('multiple notes can share the same date', async () => {
    await createCalendarNote({ userId, date: '2026-03-10', title: 'First' })
    await createCalendarNote({ userId, date: '2026-03-10', title: 'Second' })
    const result = await calendarNotesInRange(userId, '2026-03-10', '2026-03-10')
    expect(result).toHaveLength(2)
  })
})

describe('journalActions sync wiring', () => {
  it('upsertTodayJournalField enqueues a CREATE on first write for the day', async () => {
    const { entry } = await upsertTodayJournalField(userId, { oneLineMemory: 'first entry' }, '2026-01-01')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('journalEntry')
    expect(pending[0].operation).toBe('CREATE')
    expect(pending[0].entityId).toBe(entry.id)
    expect((pending[0].payload as { oneLineMemory?: string }).oneLineMemory).toBe('first entry')
  })

  it('upsertTodayJournalField enqueues an UPDATE with baseVersion on a later write the same day', async () => {
    const { entry } = await upsertTodayJournalField(userId, { oneLineMemory: 'first' }, '2026-01-02')
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await upsertTodayJournalField(userId, { reflection: 'more thoughts' }, '2026-01-02')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].entityId).toBe(entry.id)
    expect(pending[0].baseVersion).toBe(1)
  })

  it('deleteJournalEntry enqueues a DELETE mutation', async () => {
    const { entry } = await upsertTodayJournalField(userId, { oneLineMemory: 'to delete' }, '2026-01-03')
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await deleteJournalEntry(entry.id)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('DELETE')
    expect(pending[0].entityId).toBe(entry.id)
  })
})

describe('notesActions sync wiring', () => {
  it('createNote enqueues a CREATE mutation', async () => {
    const note = await createNote({ userId, title: 'Idea', content: 'Write it down' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('note')
    expect(pending[0].entityId).toBe(note.id)
  })

  it('updateNote enqueues an UPDATE with the correct baseVersion', async () => {
    const note = await createNote({ userId, title: 'Idea', content: 'Write it down' })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updateNote(note.id, { pinned: true })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })

  it('deleteNote enqueues a DELETE mutation', async () => {
    const note = await createNote({ userId, title: 'Idea', content: 'Write it down' })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await deleteNote(note.id)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('DELETE')
  })

  it('does not enqueue anything for a guest user', async () => {
    const note = await createNote({ userId: 'guest-abc', title: 'Idea', content: '' })
    expect(await getPendingMutations('guest-abc')).toHaveLength(0)
    expect(await db.notes.get(note.id)).toBeDefined()
  })
})

describe('bookActions sync wiring', () => {
  it('createBook enqueues a CREATE mutation', async () => {
    const book = await createBook({ userId, title: 'Dune', author: 'Herbert', coverColor: '#111', totalPages: 400 })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('book')
    expect(pending[0].entityId).toBe(book.id)
  })

  it('updateBook enqueues an UPDATE with the correct baseVersion', async () => {
    const book = await createBook({ userId, title: 'Dune', author: 'Herbert', coverColor: '#111', totalPages: 400 })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updateBook(book.id, { pagesRead: 50 })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})

describe('vocabActions sync wiring', () => {
  it('addVocabWord enqueues a CREATE mutation', async () => {
    const word = await addVocabWord({ userId, word: 'ephemeral', meaning: 'short-lived', synonyms: [], antonyms: [], example: 'Fame can be ephemeral.' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('vocabWord')
    expect(pending[0].entityId).toBe(word.id)
  })

  it('reviewVocabWord enqueues an UPDATE with the correct baseVersion', async () => {
    const word = await addVocabWord({ userId, word: 'ephemeral', meaning: 'short-lived', synonyms: [], antonyms: [], example: 'Fame can be ephemeral.' })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await reviewVocabWord(word, true)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})

describe('waterActions sync wiring', () => {
  it('logWater enqueues a CREATE mutation', async () => {
    const { total } = await logWater(userId, 250)
    expect(total).toBe(250)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('waterLog')
    expect((pending[0].payload as { amountMl?: number }).amountMl).toBe(250)
  })

  it('removeLastWaterLog enqueues a DELETE mutation for the most recent log', async () => {
    await logWater(userId, 250)
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await removeLastWaterLog(userId)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('DELETE')
  })
})

describe('wellnessActions sync wiring', () => {
  it('logSleep enqueues a CREATE on first write for the day', async () => {
    await logSleep(userId, { durationMinutes: 420 }, '2026-02-01')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('sleepLog')
    expect(pending[0].operation).toBe('CREATE')
  })

  it('logSleep enqueues an UPDATE with baseVersion on a later write the same night', async () => {
    await logSleep(userId, { durationMinutes: 420 }, '2026-02-02')
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await logSleep(userId, { durationMinutes: 450, quality: 4 }, '2026-02-02')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })

  it('logExercise enqueues a CREATE mutation', async () => {
    await logExercise(userId, 'run', 20, '2026-02-03')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('exerciseLog')
  })

  it('logScreenTime and logWeight share one wellnessLog row for the day, each enqueuing its own mutation', async () => {
    await logScreenTime(userId, 90, '2026-02-04')
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await logWeight(userId, 70.5, '2026-02-04')
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect((pending[0].payload as { weightKg?: number }).weightKg).toBe(70.5)

    const rows = await db.wellnessLogs.where({ userId, date: '2026-02-04' }).toArray()
    expect(rows).toHaveLength(1)
  })
})

describe('focusActions sync wiring', () => {
  it('startFocusSession enqueues a CREATE mutation', async () => {
    const session = await startFocusSession(userId, 'focus', 25)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('focusSession')
    expect(pending[0].entityId).toBe(session.id)
  })

  it('pauseFocusSession enqueues an UPDATE with the correct baseVersion', async () => {
    const session = await startFocusSession(userId, 'focus', 25)
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await pauseFocusSession(session.id)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })

  it('does not enqueue anything for a guest user', async () => {
    const session = await startFocusSession('guest-abc', 'focus', 25)
    expect(await getPendingMutations('guest-abc')).toHaveLength(0)
    expect(await db.focusSessions.get(session.id)).toBeDefined()
  })
})

describe('dsaActions sync wiring', () => {
  it('createDsaProblem enqueues a CREATE mutation', async () => {
    const problem = await createDsaProblem({
      userId, name: 'Two Sum', platform: 'LeetCode', difficulty: 'easy', topic: 'Arrays', language: 'Python', attempts: 0, solved: false,
    })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('dsaProblem')
    expect(pending[0].entityId).toBe(problem.id)
  })

  it('updateDsaProblem enqueues an UPDATE with the correct baseVersion', async () => {
    const problem = await createDsaProblem({
      userId, name: 'Two Sum', platform: 'LeetCode', difficulty: 'easy', topic: 'Arrays', language: 'Python', attempts: 0, solved: false,
    })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updateDsaProblem(problem.id, { solved: true })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})

describe('placementActions sync wiring', () => {
  it('createPlacementApplication enqueues a CREATE mutation', async () => {
    const app = await createPlacementApplication({
      userId, company: 'Acme', role: 'SWE', appliedAt: '2026-01-01', referral: false, stage: 'applied',
    })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('placementApplication')
    expect(pending[0].entityId).toBe(app.id)
  })

  it('updatePlacementApplication enqueues an UPDATE with the correct baseVersion', async () => {
    const app = await createPlacementApplication({
      userId, company: 'Acme', role: 'SWE', appliedAt: '2026-01-01', referral: false, stage: 'applied',
    })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updatePlacementApplication(app.id, { stage: 'offer' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})

describe('freelanceActions sync wiring', () => {
  it('createFreelanceClient enqueues a CREATE mutation', async () => {
    const client = await createFreelanceClient({ userId, name: 'Client A' })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('freelanceClient')
    expect(pending[0].entityId).toBe(client.id)
  })

  it('createFreelanceProject enqueues a CREATE mutation after its client', async () => {
    const client = await createFreelanceClient({ userId, name: 'Client A' })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    const project = await createFreelanceProject({
      userId, clientId: client.id, title: 'Website', status: 'planning', milestones: [], totalAmount: 1000, amountPaid: 0, currency: 'USD',
    })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('freelanceProject')
    expect(pending[0].entityId).toBe(project.id)
    expect((pending[0].payload as { clientId?: string }).clientId).toBe(client.id)
  })

  it('updateFreelanceProject enqueues an UPDATE with the correct baseVersion', async () => {
    const client = await createFreelanceClient({ userId, name: 'Client A' })
    await markApplied((await getPendingMutations(userId))[0].mutationId)
    const project = await createFreelanceProject({
      userId, clientId: client.id, title: 'Website', status: 'planning', milestones: [], totalAmount: 1000, amountPaid: 0, currency: 'USD',
    })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updateFreelanceProject(project.id, { amountPaid: 250 })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})

describe('financeActions sync wiring', () => {
  it('createFinanceTransaction enqueues a CREATE mutation', async () => {
    const txn = await createFinanceTransaction({ userId, type: 'expense', amount: 500, currency: 'INR', category: 'Food', date: '2026-01-01', recurring: false })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('financeTransaction')
    expect(pending[0].entityId).toBe(txn.id)
  })

  it('deleteFinanceTransaction enqueues a DELETE mutation', async () => {
    const txn = await createFinanceTransaction({ userId, type: 'expense', amount: 500, currency: 'INR', category: 'Food', date: '2026-01-01', recurring: false })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await deleteFinanceTransaction(txn.id)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('DELETE')
  })
})

describe('visionBoardActions sync wiring', () => {
  it('ensureVisionBoard enqueues a CREATE mutation for a new board', async () => {
    const boardId = await ensureVisionBoard(userId, undefined)
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].entityType).toBe('visionBoard')
    expect(pending[0].entityId).toBe(boardId)
  })

  it('createVisionCard strips an image card\'s content from the pushed payload but keeps it locally', async () => {
    const boardId = await ensureVisionBoard(userId, undefined)
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    const card = await createVisionCard({
      userId, boardId, type: 'image', content: 'data:image/png;base64,AAAA', x: 0, y: 0, width: 180, height: 180, rotation: 0,
    })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect((pending[0].payload as { content?: string }).content).toBeUndefined()

    const local = await db.visionCards.get(card.id)
    expect(local?.content).toBe('data:image/png;base64,AAAA')
  })

  it('createVisionCard keeps a quote card\'s content in the pushed payload', async () => {
    const boardId = await ensureVisionBoard(userId, undefined)
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await createVisionCard({ userId, boardId, type: 'quote', content: 'Stay consistent.', x: 0, y: 0, width: 220, height: 120, rotation: 0 })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect((pending[0].payload as { content?: string }).content).toBe('Stay consistent.')
  })

  it('updateVisionCard enqueues an UPDATE with the correct baseVersion', async () => {
    const boardId = await ensureVisionBoard(userId, undefined)
    await markApplied((await getPendingMutations(userId))[0].mutationId)
    const card = await createVisionCard({ userId, boardId, type: 'quote', content: 'Stay consistent.', x: 0, y: 0, width: 220, height: 120, rotation: 0 })
    await markApplied((await getPendingMutations(userId))[0].mutationId)

    await updateVisionCard(card.id, { x: 50, y: 50 })
    const pending = await getPendingMutations(userId)
    expect(pending).toHaveLength(1)
    expect(pending[0].operation).toBe('UPDATE')
    expect(pending[0].baseVersion).toBe(1)
  })
})
