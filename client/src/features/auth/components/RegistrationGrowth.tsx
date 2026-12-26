import { AnimatePresence, motion } from 'framer-motion'

const STAGES = [
  { emoji: '🌰', label: 'Seed' },
  { emoji: '🌱', label: 'Sprout' },
  { emoji: '🌿', label: 'Two leaves' },
  { emoji: '🪴', label: 'Growing plant' },
  { emoji: '🌷', label: 'Flower bud' },
  { emoji: '🌸', label: 'In bloom' },
] as const

export type GrowthStage = 0 | 1 | 2 | 3 | 4 | 5

/** Turns registration form validity into a 0-5 growth stage — purely a presentational
 *  readout of validity flags already computed for Zod/submit purposes, never a
 *  statement that the account exists yet (see `success` handling in AuthPage). */
export function computeGrowthStage(input: {
  nameValid: boolean
  emailValid: boolean
  passwordValid: boolean
  confirmValid: boolean | null
  success: boolean
}): GrowthStage {
  if (input.success) return 5
  if (input.confirmValid) return 4
  if (input.passwordValid) return 3
  if (input.emailValid) return 2
  if (input.nameValid) return 1
  return 0
}

export function RegistrationGrowth({ stage }: { stage: GrowthStage }) {
  const current = STAGES[stage]
  const pct = (stage / (STAGES.length - 1)) * 100

  return (
    <div className="flex items-center gap-3">
      <div className="relative h-10 w-10 grid place-items-center shrink-0">
        <AnimatePresence mode="wait">
          <motion.span
            key={stage}
            initial={{ scale: 0.6, opacity: 0, rotate: -6 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.7, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="text-[26px]"
          >
            {current.emoji}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>Your journey is growing</p>
          <p className="text-[11px]" style={{ color: 'var(--color-success)' }}>{current.label}</p>
        </div>
        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--color-hover)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-success))' }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>
      </div>
    </div>
  )
}
