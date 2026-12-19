import { db } from '../db/db'
import { createId } from '../utils/id'
import { awardXp, XP_REWARDS } from '../xp'
import { todayKey } from '../utils/dates'

export const GLASS_ML = 250

export async function logWater(userId: string, amountMl: number, date = todayKey()): Promise<{ xpAwarded: number; total: number }> {
  await db.waterLogs.add({ id: createId(), userId, date, amountMl, loggedAt: new Date().toISOString() })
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
  if (last) await db.waterLogs.delete(last.id)
}

export async function todayTotal(userId: string, date = todayKey()): Promise<number> {
  const logs = await db.waterLogs.where({ userId, date }).toArray()
  return logs.reduce((sum, l) => sum + l.amountMl, 0)
}
