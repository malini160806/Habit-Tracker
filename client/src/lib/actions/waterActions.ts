import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'
import { enqueueMutation } from '../sync/syncQueue'
import { getDeviceId } from '../sync/deviceId'
import { requestSync } from '../sync/syncManager'

export const GLASS_ML = 250

function isSyncable(userId: string): boolean {
  return !userId.startsWith('guest-')
}

export async function logWater(userId: string, amountMl: number, date = todayKey()): Promise<{ xpAwarded: number; total: number }> {
  const log = { id: createId(), userId, date, amountMl, loggedAt: new Date().toISOString(), version: 1 }

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.waterLogs, db.syncQueue], async () => {
      await db.waterLogs.add(log)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'waterLog',
        entityId: log.id,
        operation: 'CREATE',
        payload: log as unknown as Record<string, unknown>,
      })
    })
    requestSync('water-log')
  } else {
    await db.waterLogs.add(log)
  }

  const total = await todayTotal(userId, date)

  const profile = await db.userProfiles.get(userId)
  const target = profile?.waterTargetMl ?? 2000
  let xpAwarded = 0
  if (total >= target && total - amountMl < target) {
    const result = await awardXp(userId, XP_REWARDS.waterTarget, 'Reached daily water target', 'water-target', `water-target:${userId}:${date}`)
    xpAwarded = result.awarded ? result.amount : 0
  }
  return { xpAwarded, total }
}

export async function removeLastWaterLog(userId: string, date = todayKey()): Promise<void> {
  const logs = await db.waterLogs.where({ userId, date }).sortBy('loggedAt')
  const last = logs[logs.length - 1]
  if (!last) return
  const baseVersion = last.version ?? 1

  if (isSyncable(userId)) {
    await db.transaction('rw', [db.waterLogs, db.syncQueue], async () => {
      await db.waterLogs.delete(last.id)
      await enqueueMutation({
        userId,
        deviceId: getDeviceId(),
        entityType: 'waterLog',
        entityId: last.id,
        operation: 'DELETE',
        payload: {},
        baseVersion,
      })
    })
    requestSync('water-log-delete')
  } else {
    await db.waterLogs.delete(last.id)
  }
}

export async function todayTotal(userId: string, date = todayKey()): Promise<number> {
  const logs = await db.waterLogs.where({ userId, date }).toArray()
  return logs.reduce((sum, l) => sum + l.amountMl, 0)
}
