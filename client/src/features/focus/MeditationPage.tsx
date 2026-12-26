import { useEffect, useRef, useState } from 'react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { BreathingFlower, type BreathPhase } from './BreathingFlower'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { logMeditation } from '@/lib/actions/wellnessActions'

const DURATIONS = [1, 3, 5, 10]
const CYCLE_SECONDS = 12 // 4s inhale, 4s hold, 4s exhale

export default function MeditationPage() {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const [minutes, setMinutes] = useState<number | null>(null)
  const [remaining, setRemaining] = useState(0)
  const [phase, setPhase] = useState<BreathPhase>('idle')
  const startRef = useRef<number>(0)

  useEffect(() => {
    if (minutes === null) return
    startRef.current = Date.now()
    const totalMs = minutes * 60 * 1000
    const interval = setInterval(() => {
      const elapsed = Date.now() - startRef.current
      const remainingMs = totalMs - elapsed
      setRemaining(Math.max(0, Math.ceil(remainingMs / 1000)))

      const cyclePos = (elapsed / 1000) % CYCLE_SECONDS
      if (cyclePos < 4) setPhase('inhale')
      else if (cyclePos < 8) setPhase('hold')
      else setPhase('exhale')

      if (remainingMs <= 0) {
        clearInterval(interval)
        setPhase('idle')
        if (userId) {
          logMeditation(userId, minutes)
          pushToast({ message: `${minutes} minute${minutes > 1 ? 's' : ''} of meditation complete`, variant: 'success' })
        }
        setMinutes(null)
      }
    }, 200)
    return () => clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minutes])

  const mins = Math.floor(remaining / 60)
  const secs = remaining % 60

  return (
    <div className="space-y-6">
      <h2 className="text-[22px]" style={{ fontFamily: 'var(--font-display)' }}>Meditation</h2>

      <Card className="flex flex-col items-center py-12">
        <BreathingFlower phase={phase} />
        <p className="mt-5 text-[16px] capitalize" style={{ color: 'var(--color-primary)' }}>
          {minutes !== null ? phase : 'Ready when you are'}
        </p>
        {minutes !== null && (
          <p className="text-[13px] font-[var(--font-mono)] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')} remaining
          </p>
        )}

        {minutes === null ? (
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {DURATIONS.map((d) => (
              <Button key={d} variant="secondary" onClick={() => setMinutes(d)}>{d} min</Button>
            ))}
          </div>
        ) : (
          <Button variant="ghost" className="mt-6" onClick={() => setMinutes(null)}>End session</Button>
        )}
      </Card>
    </div>
  )
}
