import { db } from '../db/db'

const USER_SCOPED_TABLES = db.tables.map((t) => t.name).filter((n) => n !== 'userProfiles')

export async function exportBackup(userId: string): Promise<Blob> {
  const profile = await db.userProfiles.get(userId)
  const data: Record<string, unknown[]> = { userProfiles: profile ? [profile] : [] }

  for (const name of USER_SCOPED_TABLES) {
    const table = db.table(name)
    data[name] = await table.where('userId').equals(userId).toArray()
  }

  const payload = { exportedAt: new Date().toISOString(), version: 1, data }
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
}

export async function importBackup(file: File): Promise<void> {
  const text = await file.text()
  const payload = JSON.parse(text) as { data: Record<string, unknown[]> }

  await db.transaction('rw', db.tables, async () => {
    for (const [name, rows] of Object.entries(payload.data)) {
      if (!rows.length) continue
      const table = db.table(name)
      await table.bulkPut(rows as never[])
    }
  })
}

export async function resetAllData(userId: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const name of USER_SCOPED_TABLES) {
      const table = db.table(name)
      await table.where('userId').equals(userId).delete()
    }
    await db.userProfiles.update(userId, { xp: 0, level: 1, onboardingComplete: false })
    const { DEFAULT_ONBOARDING } = await import('@/features/onboarding/onboardingTypes')
    await db.appSettings.add({
      id: `settings-${userId}`, userId, theme: 'midnight-garden', timezone: 'Asia/Kolkata', dateFormat: 'dd MMM yyyy',
      currency: 'INR', startOfWeek: 1, reducedMotion: false, animationIntensity: 'high', soundEnabled: true,
      dashboardWidgetOrder: DEFAULT_ONBOARDING.widgets, hiddenWidgets: [], widgetSizes: {}, widgetColors: {}, aiConsent: false,
    })
  })
}

export async function deleteAccount(userId: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const name of USER_SCOPED_TABLES) {
      const table = db.table(name)
      await table.where('userId').equals(userId).delete()
    }
    await db.userProfiles.delete(userId)
  })
}
