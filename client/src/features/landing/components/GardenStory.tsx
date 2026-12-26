import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle2, Circle, Award } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useUiStore } from '@/lib/stores/uiStore'
import { SectionHeading } from './SectionHeading'

/** Mirrors the real growth-stage ladder from features/garden/gardenLogic.ts (seed →
 *  sprout → small-plant → growing-plant → bud → blooming-flower → mature-flower) so
 *  this illustrative slider matches the actual in-app rules rather than inventing a
 *  "Day 100" milestone the product doesn't have. All state here is local to this
 *  component — nothing is written to Dexie or any account, and no login is required. */
interface GardenStage {
  key: string
  emoji: string
  label: string
  day: number
  streak: number
  xp: number
  achievement?: string
}

const STAGES: GardenStage[] = [
  { key: 'seed', emoji: '🌰', label: 'Seed', day: 0, streak: 0, xp: 0 },
  { key: 'sprout', emoji: '🌱', label: 'Sprout', day: 2, streak: 2, xp: 20 },
  { key: 'small-plant', emoji: '🌿', label: 'Small plant', day: 6, streak: 6, xp: 60 },
  { key: 'growing-plant', emoji: '🪴', label: 'Growing plant', day: 13, streak: 13, xp: 130 },
  { key: 'bud', emoji: '🌷', label: 'Budding', day: 20, streak: 20, xp: 230, achievement: 'One Week Strong' },
  { key: 'blooming-flower', emoji: '🌸', label: 'Blooming', day: 29, streak: 29, xp: 350 },
  { key: 'mature-flower', emoji: '🌼', label: 'Fully grown', day: 35, streak: 35, xp: 480, achievement: 'Consistency Champion' },
]

export function GardenStory() {
  const [stageIndex, setStageIndex] = useState(0)
  const [completedToday, setCompletedToday] = useState(false)
  const pushCelebration = useUiStore((s) => s.pushCelebration)
  const navigate = useNavigate()
  const stage = STAGES[stageIndex]

  function completeHabit() {
    if (completedToday) return
    setCompletedToday(true)
    pushCelebration({ kind: 'xp', payload: { amount: 10 } })
    setStageIndex((i) => Math.min(STAGES.length - 1, i + 1))
    if (stageIndex + 1 === STAGES.length - 1) pushCelebration({ kind: 'confetti' })
  }

  return (
    <section
      className="py-20 md:py-28 px-4 relative overflow-hidden"
      style={{ background: 'color-mix(in srgb, var(--color-success) 6%, var(--color-bg-secondary))' }}
    >
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-40"
        style={{ background: 'radial-gradient(60% 50% at 50% 100%, color-mix(in srgb, var(--color-success) 25%, transparent), transparent 70%)' }}
      />

      <div className="max-w-[900px] mx-auto">
        <SectionHeading
          eyebrow="The Garden"
          title="Watch your consistency grow."
          description="Every habit you complete nurtures your digital garden. Stay consistent, earn rewards and watch your little garden become a thriving forest."
        />

        <div
          className="mt-12 rounded-3xl border p-6 md:p-10"
          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="grid md:grid-cols-[1fr_auto] gap-8 items-center">
            <div className="flex flex-col items-center">
              <div className="relative h-40 w-40 md:h-48 md:w-48 grid place-items-center">
                <div
                  aria-hidden
                  className="absolute inset-0 rounded-full blur-2xl opacity-60"
                  style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--color-success) 35%, transparent), transparent 70%)' }}
                />
                <AnimatePresence mode="wait">
                  <motion.span
                    key={stage.key}
                    initial={{ scale: 0.5, opacity: 0, rotate: -8 }}
                    animate={{ scale: 1, opacity: 1, rotate: 0 }}
                    exit={{ scale: 0.6, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                    className="text-[72px] md:text-[88px] select-none"
                  >
                    {stage.emoji}
                  </motion.span>
                </AnimatePresence>
              </div>
              <p className="mt-3 text-[15px]" style={{ fontFamily: 'var(--font-display)' }}>{stage.label}</p>
            </div>

            <div className="w-full md:w-[280px] space-y-4">
              <div>
                <input
                  type="range"
                  min={0}
                  max={STAGES.length - 1}
                  value={stageIndex}
                  onChange={(e) => { setStageIndex(Number(e.target.value)); setCompletedToday(false) }}
                  className="w-full accent-[var(--color-success)]"
                  aria-label="Garden growth stage"
                />
                <div className="flex justify-between text-[10px] mt-1" style={{ color: 'var(--color-text-secondary)' }}>
                  <span>Day 0</span>
                  <span>Day {STAGES[STAGES.length - 1].day}+</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
                  <p className="text-[16px]" style={{ fontFamily: 'var(--font-mono)' }}>{stage.streak}</p>
                  <p className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>day streak</p>
                </div>
                <div className="rounded-xl border p-2.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
                  <p className="text-[16px]" style={{ fontFamily: 'var(--font-mono)' }}>{stage.xp}</p>
                  <p className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>example XP</p>
                </div>
              </div>

              <AnimatePresence>
                {stage.achievement && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px]"
                    style={{ background: 'color-mix(in srgb, var(--color-secondary) 18%, transparent)', color: 'var(--color-secondary)' }}
                  >
                    <Award className="h-3.5 w-3.5 shrink-0" /> {stage.achievement}
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={completeHabit}
                disabled={completedToday}
                className="w-full flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-[13px] transition-colors disabled:opacity-60"
                style={{ borderColor: 'var(--color-border)', background: completedToday ? 'color-mix(in srgb, var(--color-success) 16%, transparent)' : 'var(--color-bg-secondary)' }}
              >
                {completedToday ? <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--color-success)' }} /> : <Circle className="h-4 w-4" />}
                {completedToday ? 'Habit completed — garden growing!' : "Complete today's habit"}
              </button>
            </div>
          </div>
        </div>

        <div className="text-center mt-8">
          <Button size="lg" onClick={() => navigate('/register')}>Start growing your garden</Button>
        </div>
      </div>
    </section>
  )
}
