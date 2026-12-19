import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import type { FocusSession } from '../db/types'

export async function startFocusSession(userId: string, type: FocusSession['type'], durationMinutes: number, linkedTaskId?: string): Promise<FocusSession> {
  const session: FocusSession = {
    id: createId(), userId, type, durationMinutes, startedAt: new Date().toISOString(), completed: false, linkedTaskId,
  }
  await db.focusSessions.add(session)
  return session
}

export async function completeFocusSession(id: string): Promise<{ xpAwarded: number }> {
  const session = await db.focusSessions.get(id)
  if (!session) return { xpAwarded: 0 }
  await db.focusSessions.update(id, { completed: true, endedAt: new Date().toISOString() })

  let xpAwarded = 0
  if (session.type === 'focus') {
    const result = await awardXp(session.userId, XP_REWARDS.focusSession, 'Completed a focus session', 'focus-session', `focus:${id}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded }
}

export async function pauseFocusSession(id: string): Promise<void> {
  await db.focusSessions.update(id, { pausedAt: new Date().toISOString() })
}

export async function resumeFocusSession(id: string): Promise<void> {
  const session = await db.focusSessions.get(id)
  if (!session?.pausedAt) return
  const pausedSeconds = (Date.now() - new Date(session.pausedAt).getTime()) / 1000
  await db.focusSessions.update(id, {
    pausedAt: undefined,
    pausedAccumSeconds: (session.pausedAccumSeconds ?? 0) + pausedSeconds,
  })
}

export function elapsedSeconds(session: FocusSession): number {
  const end = session.pausedAt ? new Date(session.pausedAt).getTime() : Date.now()
  const raw = (end - new Date(session.startedAt).getTime()) / 1000
  return Math.max(0, raw - (session.pausedAccumSeconds ?? 0))
}

export async function abandonFocusSession(id: string): Promise<void> {
  await db.focusSessions.update(id, { endedAt: new Date().toISOString(), completed: false })
}

export async function todayFocusMinutes(userId: string): Promise<number> {
  const date = todayKey()
  const sessions = await db.focusSessions
    .where('userId').equals(userId)
    .and((s) => s.completed && s.type === 'focus' && s.startedAt.startsWith(date))
    .toArray()
  return sessions.reduce((sum, s) => sum + s.durationMinutes, 0)
}
