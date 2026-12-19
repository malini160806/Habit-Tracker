import { motion } from 'framer-motion'

export type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'idle'

const PHASE_SCALE: Record<BreathPhase, number> = { inhale: 1.35, hold: 1.35, exhale: 0.85, idle: 1 }
const PHASE_DURATION: Record<BreathPhase, number> = { inhale: 4, hold: 4, exhale: 4, idle: 0.6 }

export function BreathingFlower({ phase, color = '#B9A0F5' }: { phase: BreathPhase; color?: string }) {
  const petals = 8
  return (
    <motion.svg
      width={220}
      height={220}
      viewBox="-60 -60 120 120"
      animate={{ scale: PHASE_SCALE[phase] }}
      transition={{ duration: PHASE_DURATION[phase], ease: 'easeInOut' }}
    >
      {Array.from({ length: petals }).map((_, i) => (
        <ellipse
          key={i}
          cx={0}
          cy={-26}
          rx={14}
          ry={26}
          fill={color}
          opacity={0.75}
          transform={`rotate(${(360 / petals) * i})`}
        />
      ))}
      <circle cx={0} cy={0} r={14} fill="var(--color-secondary)" />
    </motion.svg>
  )
}
