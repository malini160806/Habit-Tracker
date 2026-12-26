import { useEffect, useRef, useState } from 'react'
import { Download, Upload, Trash2, AlertTriangle } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Input, Label, Select } from '@/components/ui/Field'
import { AccountSection } from './AccountSection'
import { CustomizeWorkspaceSection } from './CustomizeWorkspaceSection'
import { useCurrentUser, useCurrentUserId, useSettings } from '@/lib/hooks/useCurrentUser'
import { useSessionStore } from '@/lib/stores/sessionStore'
import { useUiStore } from '@/lib/stores/uiStore'
import { db } from '@/lib/db/db'
import { exportBackup, importBackup, resetAllData, deleteAccount } from '@/lib/actions/backupActions'
import { createGuestUser } from '@/lib/db/seed'
import { todayKey } from '@/lib/utils/dates'
import type { AppSettings, ThemeName } from '@/lib/db/types'

const THEMES: { value: ThemeName; label: string }[] = [
  { value: 'midnight-garden', label: 'Midnight Garden' },
  { value: 'obsidian-gold', label: 'Obsidian Gold' },
  { value: 'forest-green', label: 'Forest Green' },
  { value: 'warm-light', label: 'Warm Light' },
]

export default function SettingsPage() {
  const userId = useCurrentUserId()
  const user = useCurrentUser()
  const settings = useSettings()
  const pushToast = useUiStore((s) => s.pushToast)
  const requestConfirm = useUiStore((s) => s.requestConfirm)
  const setSession = useSessionStore((s) => s.setSession)
  const fileRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState(user?.name ?? '')

  useEffect(() => {
    if (user) setName(user.name)
  }, [user?.name])

  if (!user || !settings) return null

  async function saveProfile() {
    if (!userId) return
    await db.userProfiles.update(userId, { name })
    pushToast({ message: 'Profile updated', variant: 'success' })
  }

  const settingsId = settings.id

  async function updateSettings<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    await db.appSettings.update(settingsId, { [key]: value } as Partial<AppSettings>)
  }

  async function handleExport() {
    if (!userId) return
    const blob = await exportBackup(userId)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lifeos-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushToast({ message: 'Backup downloaded', variant: 'success' })
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    requestConfirm({
      title: 'Restore from backup?',
      description: 'This will merge the backup data into your current account. Existing records with the same ID will be overwritten.',
      confirmLabel: 'Restore',
      onConfirm: async () => {
        await importBackup(file)
        pushToast({ message: 'Backup restored', variant: 'success' })
      },
    })
    e.target.value = ''
  }

  function handleReset() {
    requestConfirm({
      title: 'Reset all data?',
      description: 'This permanently deletes every habit, task, goal, and log you have. Your account itself is kept. This cannot be undone.',
      danger: true,
      confirmLabel: 'Reset everything',
      onConfirm: async () => {
        if (!userId) return
        await resetAllData(userId)
        pushToast({ message: 'All data has been reset', variant: 'success' })
      },
    })
  }

  function handleDeleteAccount() {
    requestConfirm({
      title: 'Delete your account?',
      description: 'This permanently deletes your profile and all associated data on this device. This cannot be undone.',
      danger: true,
      confirmLabel: 'Delete account',
      onConfirm: async () => {
        if (!userId) return
        await deleteAccount(userId)
        const newId = await createGuestUser()
        setSession(newId, true)
        window.location.href = '/onboarding'
      },
    })
  }

  return (
    <div className="space-y-6 max-w-[720px]">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Settings</h2>

      <AccountSection />

      <Card className="!p-5">
        <p className="text-[14px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Profile</p>
        <div className="flex gap-3 items-end">
          <div className="flex-1"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <Button onClick={saveProfile}>Save</Button>
        </div>
      </Card>

      <Card className="!p-5">
        <p className="text-[14px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Appearance</p>
        <div className="grid grid-cols-2 gap-3 mb-4">
          {THEMES.map((t) => (
            <button
              key={t.value}
              onClick={() => updateSettings('theme', t.value)}
              className="rounded-xl border px-3 py-2.5 text-[12.5px] text-left"
              style={{ borderColor: settings.theme === t.value ? 'var(--color-primary)' : 'var(--color-border)', background: 'var(--color-bg-secondary)' }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Animation intensity</Label>
            <Select value={settings.animationIntensity} onChange={(e) => updateSettings('animationIntensity', e.target.value as typeof settings.animationIntensity)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <div className="flex items-end pb-2.5">
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" checked={settings.reducedMotion} onChange={(e) => updateSettings('reducedMotion', e.target.checked)} />
              Reduced motion
            </label>
          </div>
        </div>
      </Card>

      <Card className="!p-5">
        <p className="text-[14px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Preferences</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Timezone</Label>
            <Input value={settings.timezone} onChange={(e) => updateSettings('timezone', e.target.value)} />
          </div>
          <div>
            <Label>Currency</Label>
            <Input value={settings.currency} onChange={(e) => updateSettings('currency', e.target.value)} />
          </div>
          <div>
            <Label>Start of week</Label>
            <Select value={settings.startOfWeek} onChange={(e) => updateSettings('startOfWeek', Number(e.target.value) as 0 | 1)}>
              <option value={1}>Monday</option>
              <option value={0}>Sunday</option>
            </Select>
          </div>
          <div>
            <Label>Daily water target (ml)</Label>
            <Input type="number" value={user.waterTargetMl} onChange={(e) => userId && db.userProfiles.update(userId, { waterTargetMl: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Books per year target</Label>
            <Input type="number" value={user.bookTargetPerYear} onChange={(e) => userId && db.userProfiles.update(userId, { bookTargetPerYear: Number(e.target.value) })} />
          </div>
          <div className="flex items-end pb-2.5">
            <label className="flex items-center gap-2 text-[12.5px]">
              <input type="checkbox" checked={settings.soundEnabled} onChange={(e) => updateSettings('soundEnabled', e.target.checked)} />
              Sound effects
            </label>
          </div>
        </div>
      </Card>

      <CustomizeWorkspaceSection settings={settings} />

      <Card className="!p-5">
        <p className="text-[14px] mb-3" style={{ fontFamily: 'var(--font-display)' }}>Data management</p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={handleExport}><Download className="h-3.5 w-3.5" /> Export JSON backup</Button>
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Restore from backup</Button>
          <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImport} />
        </div>
      </Card>

      <Card className="!p-5" style={{ borderColor: 'var(--color-danger)' }}>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-4 w-4" style={{ color: 'var(--color-danger)' }} />
          <p className="text-[14px]" style={{ fontFamily: 'var(--font-display)' }}>Danger zone</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="danger" size="sm" onClick={handleReset}><Trash2 className="h-3.5 w-3.5" /> Reset all data</Button>
          <Button variant="danger" size="sm" onClick={handleDeleteAccount}><Trash2 className="h-3.5 w-3.5" /> Delete account</Button>
        </div>
      </Card>
    </div>
  )
}
