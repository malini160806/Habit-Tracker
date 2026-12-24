import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'
import type { FocusSession } from '../db/types'

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

async function pushFocusUpdate(id: string, patch: Record<string, unknown>): Promise<void> {
  const existing = await db.focusSessions.get(id)
  if (!existing) return
  const baseVersion = existing.version ?? 1

  if (isSyncable(existing.userId)) {
    await db.transaction('rw', [db.focusSessions, db.syncQueue], async () => {
      await db.focusSessions.update(id, { ...patch, version: baseVersion + 1 } as Partial<FocusSession>)
      await enqueueMutation({
        userId: existing.userId,
        deviceId: getDeviceId(),
        entityType: 'focusSession',
        entityId: id,
        operation: 'UPDATE',
        payload: patch,
        baseVersion,
      })
    })
    requestSync('focus-session')
  } else {
    await db.focusSessions.update(id, patch as Partial<FocusSession>)
  }
}

export async function startFocusSession(userId: string, type: FocusSession['type'], durationMinutes: number, linkedTaskId?: string): Promise<FocusSession> {
  const session: FocusSession = {
    id: createId(), userId, type, durationMinutes, startedAt: new Date().toISOString(), completed: false, linkedTaskId, version: 1,
  }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.focusSessions, db.syncQueue], async () => {
      await db.focusSessions.add(session)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'focusSession',
        entityId: session.id,
        operation: 'CREATE',
        payload: session as unknown as Record<string, unknown>,
      })
    })
    requestSync('focus-session-start')
  } else {
    await db.focusSessions.add(session)
  }
  return session
}

export async function completeFocusSession(id: string): Promise<{ xpAwarded: number }> {
  const session = await db.focusSessions.get(id)
  if (!session) return { xpAwarded: 0 }
  await pushFocusUpdate(id, { completed: true, endedAt: new Date().toISOString() })

  let xpAwarded = 0
  if (session.type === 'focus') {
    const result = await awardXp(session.userId, XP_REWARDS.focusSession, 'Completed a focus session', 'focus-session', `focus:${id}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}

export async function pauseFocusSession(id: string): Promise<void> {
  await pushFocusUpdate(id, { pausedAt: new Date().toISOString() })
}

export async function resumeFocusSession(id: string): Promise<void> {
  const session = await db.focusSessions.get(id)
  if (!session?.pausedAt) return
  const pausedSeconds = (Date.now() - new Date(session.pausedAt).getTime()) / 1000
  // pausedAt must be explicitly null (not omitted) so the server clears the column —
  // an omitted key in a partial UPDATE payload leaves the existing value untouched.
  await pushFocusUpdate(id, {
    pausedAt: null,
    pausedAccumSeconds: (session.pausedAccumSeconds ?? 0) + pausedSeconds,
  })
}

export function elapsedSeconds(session: FocusSession): number {
  const end = session.pausedAt ? new Date(session.pausedAt).getTime() : Date.now()
  const raw = (end - new Date(session.startedAt).getTime()) / 1000
  return Math.max(0, raw - (session.pausedAccumSeconds ?? 0))
}

export async function abandonFocusSession(id: string): Promise<void> {
  await pushFocusUpdate(id, { endedAt: new Date().toISOString(), completed: false })
}

export async function todayFocusMinutes(userId: string): Promise<number> {
  const date = todayKey()
  const sessions = await db.focusSessions
    .where('userId').equals(userId)
    .and((s) => s.completed && s.type === 'focus' && s.startedAt.startsWith(date))
    .toArray()
  return sessions.reduce((sum, s) => sum + s.durationMinutes, 0)
}
