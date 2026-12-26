import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { CheckCircle2, Circle, Flame, Sparkles } from 'lucide-react'
import { ProgressRing } from '@/components/ui/ProgressRing'

interface SampleHabit {
  label: string
  done: boolean
}

const INITIAL_HABITS: SampleHabit[] = [
  { label: 'Morning workout', done: true },
  { label: 'Read 20 pages', done: true },
  { label: 'Drink water', done: false },
]

const WEEK = [1, 1, 0, 1, 1, 1, 0]

/**
 * Three floating "glass" preview widgets around the auth illustration. Everything
 * here is local component state seeded with fictional sample content — clicking the
 * sample checkbox never creates a real habit, awards real XP, or calls any API; it
 * only nudges this page's own decorative numbers and makes the mascot happy via
 * `onSampleWin`.
 */
export function AuthFloatingWidgets({ onSampleWin }: { onSampleWin?: () => void }) {
  const [habits, setHabits] = useState(INITIAL_HABITS)
  const [xpBurst, setXpBurst] = useState(0)
  const prefersReducedMotion = useReducedMotion()
  const doneCount = habits.filter((h) => h.done).length

  function toggle(i: number) {
    setHabits((prev) => {
      const next = prev.map((h, idx) => (idx === i ? { ...h, done: !h.done } : h))
      if (next[i].done) {
        setXpBurst((n) => n + 1)
        onSampleWin?.()
      }
      return next
    })
  }

  const floatTransition = (delay: number) =>
    prefersReducedMotion ? undefined : { duration: 4.5 + delay, repeat: Infinity, ease: 'easeInOut' as const }

  return (
    <>
      <motion.div
        className="absolute top-[8%] left-[4%] w-[190px] rounded-2xl border p-3.5 backdrop-blur-md"
        style={{ background: 'color-mix(in srgb, var(--color-card) 70%, transparent)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        animate={prefersReducedMotion ? undefined : { y: [0, -8, 0] }}
        transition={floatTransition(0)}
        whileHover={{ scale: 1.03 }}
      >
        <p className="text-[10.5px] mb-2 font-medium" style={{ color: 'var(--color-text-secondary)' }}>Today's habits</p>
        <div className="space-y-1.5">
          {habits.map((h, i) => (
            <button
              key={h.label}
              type="button"
              onClick={() => toggle(i)}
              className="w-full flex items-center gap-1.5 text-[11.5px] text-left"
              aria-pressed={h.done}
            >
              {h.done ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-success)' }} />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
              )}
              <span style={{ color: h.done ? 'var(--color-text-secondary)' : 'var(--color-text)', textDecoration: h.done ? 'line-through' : 'none' }}>
                {h.label}
              </span>
            </button>
          ))}
        </div>
        {xpBurst > 0 && (
          <motion.p
            key={xpBurst}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: [0, 1, 0], y: -8 }}
            transition={{ duration: 1 }}
            className="mt-1.5 text-[10.5px] flex items-center gap-1"
            style={{ color: 'var(--color-secondary)' }}
          >
            <Sparkles className="h-3 w-3" /> +10 XP
          </motion.p>
        )}
      </motion.div>

      <motion.div
        className="absolute top-[42%] right-[2%] w-[140px] rounded-2xl border p-3.5 backdrop-blur-md"
        style={{ background: 'color-mix(in srgb, var(--color-card) 70%, transparent)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        animate={prefersReducedMotion ? undefined : { y: [0, 7, 0] }}
        transition={floatTransition(0.6)}
        whileHover={{ scale: 1.03 }}
      >
        <div className="flex items-center gap-1.5 mb-2" style={{ color: 'var(--color-secondary)' }}>
          <Flame className="h-4 w-4" />
          <span className="text-[16px]" style={{ fontFamily: 'var(--font-mono)' }}>14</span>
          <span className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>day streak</span>
        </div>
        <div className="flex gap-1">
          {WEEK.map((d, i) => (
            <span key={i} className="h-5 w-3 rounded-full" style={{ background: d ? 'var(--color-success)' : 'var(--color-hover)' }} />
          ))}
        </div>
      </motion.div>

      <motion.div
        className="absolute bottom-[10%] left-[10%] rounded-2xl border p-3 backdrop-blur-md flex items-center gap-2.5"
        style={{ background: 'color-mix(in srgb, var(--color-card) 70%, transparent)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
        transition={floatTransition(1.1)}
        whileHover={{ scale: 1.03 }}
      >
        <ProgressRing pct={Math.round((doneCount / habits.length) * 100)} size={44} stroke={4.5}>
          <span className="text-[10px]" style={{ fontFamily: 'var(--font-mono)' }}>{Math.round((doneCount / habits.length) * 100)}%</span>
        </ProgressRing>
        <div>
          <p className="text-[11px]" style={{ color: 'var(--color-text)' }}>This week</p>
          <p className="text-[9.5px]" style={{ color: 'var(--color-text-secondary)' }}>completed</p>
        </div>
      </motion.div>
    </>
  )
}
