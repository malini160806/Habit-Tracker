import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Play, Pause, RotateCcw, Maximize2, Minimize2 } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { NumericInput } from '@/components/ui/NumericInput'
import { db } from '@/lib/db/db'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import {
  startFocusSession, completeFocusSession, abandonFocusSession, pauseFocusSession, resumeFocusSession, elapsedSeconds,
} from '@/lib/actions/focusActions'
import type { FocusSession } from '@/lib/db/types'
import { format } from 'date-fns'

const PRESETS: { type: FocusSession['type']; label: string; minutes: number }[] = [
  { type: 'focus', label: 'Focus', minutes: 25 },
  { type: 'short-break', label: 'Short break', minutes: 5 },
  { type: 'long-break', label: 'Long break', minutes: 15 },
]

export default function FocusPage() {
  const userId = useCurrentUserId()
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const pushToast = useUiStore((s) => s.pushToast)
  const [customMinutes, setCustomMinutes] = useState<number | null>(25)
  const [fullscreen, setFullscreen] = useState(false)
  const [, forceTick] = useState(0)

  const active = useLiveQuery(
    () => (userId ? db.focusSessions.where('userId').equals(userId).and((s) => !s.completed && !s.endedAt).first() : undefined),
    [userId],
  )
  const history = useLiveQuery(
    () => (userId ? db.focusSessions.where('userId').equals(userId).and((s) => s.completed).reverse().sortBy('startedAt') : []),
    [userId],
  ) ?? []

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  useEffect(() => {
    if (active && !active.pausedAt) {
      intervalRef.current = setInterval(() => forceTick((t) => t + 1), 1000)
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [active?.id, active?.pausedAt])

  async function start(type: FocusSession['type'], minutes: number) {
    if (!userId) return
    await startFocusSession(userId, type, minutes)
  }

  async function handleComplete() {
    if (!active) return
    const { xpAwarded } = await completeFocusSession(active.id)
    if (xpAwarded > 0) {
      pushCelebration({ kind: 'confetti' })
      pushCelebration({ kind: 'xp', payload: { amount: xpAwarded } })
      pushToast({ message: 'Focus session complete', variant: 'xp' })
    }
  }

  const totalSeconds = (active?.durationMinutes ?? 0) * 60
  const elapsed = active ? elapsedSeconds(active) : 0
  const remaining = Math.max(0, totalSeconds - elapsed)
  const pct = totalSeconds > 0 ? (elapsed / totalSeconds) * 100 : 0

  useEffect(() => {
    if (active && remaining <= 0) {
      handleComplete()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining, active?.id])

  const mins = Math.floor(remaining / 60)
  const secs = Math.floor(remaining % 60)
  const todayMinutes = history.filter((h) => h.startedAt.startsWith(new Date().toISOString().slice(0, 10)) && h.type === 'focus').reduce((s, h) => s + h.durationMinutes, 0)

  const content = (
    <div className="flex flex-col items-center justify-center py-10">
      <ProgressRing pct={active ? pct : 0} size={220} stroke={10} color={active?.type === 'focus' ? 'var(--color-primary)' : 'var(--color-success)'}>
        <div className="text-center">
          <p className="text-[42px] font-[var(--font-mono)]">{String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}</p>
          <p className="text-[11px] uppercase tracking-widest" style={{ color: 'var(--color-text-secondary)' }}>{active?.type.replace('-', ' ') ?? 'Ready'}</p>
        </div>
      </ProgressRing>

      <div className="flex flex-wrap justify-center gap-2.5 mt-7">
        {!active ? (
          PRESETS.map((p) => <Button key={p.type} onClick={() => start(p.type, p.minutes)}><Play className="h-4 w-4" /> {p.label} ({p.minutes}m)</Button>)
        ) : (
          <>
            {active.pausedAt ? (
              <Button onClick={() => resumeFocusSession(active.id)}><Play className="h-4 w-4" /> Resume</Button>
            ) : (
              <Button variant="secondary" onClick={() => pauseFocusSession(active.id)}><Pause className="h-4 w-4" /> Pause</Button>
            )}
            <Button variant="ghost" onClick={() => abandonFocusSession(active.id)}><RotateCcw className="h-4 w-4" /> Reset</Button>
          </>
        )}
      </div>

      {!active && (
        <div className="flex items-center gap-2 mt-4">
          <NumericInput
            value={customMinutes}
            onValueChange={setCustomMinutes}
            min={5}
            max={120}
            allowDecimal={false}
            className="!w-16 !px-2 !py-1 text-[12px] text-center"
          />
          <Button variant="secondary" size="sm" disabled={customMinutes == null} onClick={() => customMinutes != null && start('focus', customMinutes)}>Custom session</Button>
        </div>
      )}

      <button onClick={() => setFullscreen((f) => !f)} className="mt-6 flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
        {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />} {fullscreen ? 'Exit fullscreen' : 'Fullscreen focus mode'}
      </button>
    </div>
  )

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center" style={{ background: 'var(--color-bg)' }}>
        {content}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Focus Timer</h2>
      <Card>{content}</Card>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]">{todayMinutes}m</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>focused today</p></Card>
        <Card className="!p-4 text-center"><p className="text-[20px] font-[var(--font-mono)]">{history.filter((h) => h.type === 'focus').length}</p><p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>sessions total</p></Card>
      </div>

      <div>
        <p className="text-[14px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>Session history</p>
        <Card className="!p-0 divide-y" style={{ borderColor: 'var(--color-border)' }}>
          {history.slice(0, 10).map((h) => (
            <div key={h.id} className="flex items-center justify-between px-4 py-2.5 text-[12.5px]">
              <span className="capitalize">{h.type.replace('-', ' ')}</span>
              <span style={{ color: 'var(--color-text-secondary)' }}>{h.durationMinutes}m · {format(new Date(h.startedAt), 'd MMM, h:mm a')}</span>
            </div>
          ))}
          {history.length === 0 && <p className="text-[12.5px] px-4 py-6 text-center" style={{ color: 'var(--color-text-secondary)' }}>No sessions yet.</p>}
        </Card>
      </div>
    </div>
  )
}
