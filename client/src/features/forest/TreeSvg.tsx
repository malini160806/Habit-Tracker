import { motion } from 'framer-motion'
import { useMemo } from 'react'

const LEAF_COLOR_BY_LEVEL: Record<number, string> = {
  1: '#8a9a6a', 2: '#7fab7a', 3: '#6fae7d', 4: '#5fae82', 5: '#58b08a',
  6: '#91CEAA', 7: '#7fc79e', 8: '#F2CB75', 9: '#f0b85c', 10: '#f5c76b',
}
const BLOSSOM_COLOR = '#EBA8C4'

export function TreeSvg({ level, size = 220, falling = true }: { level: number; size?: number; falling?: boolean }) {
  const leafColor = LEAF_COLOR_BY_LEVEL[Math.min(10, Math.max(1, level))]
  const showBlossoms = level >= 6
  const golden = level >= 8
  const magical = level === 10

  const trunkHeight = 30 + level * 8
  const canopyRadius = 18 + level * 7.2

  const branches = useMemo(() => Math.min(6, Math.max(0, level - 1)), [level])
  const petals = useMemo(() => (showBlossoms ? Array.from({ length: 10 }, (_, i) => i) : []), [showBlossoms])

  if (level <= 1) {
    return (
      <svg width={size} height={size} viewBox="-60 -60 120 120">
        <ellipse cx="0" cy="40" rx="30" ry="7" fill="rgba(0,0,0,0.15)" />
        <circle cx="0" cy="34" r="5" fill="#8a6a4a" />
        <circle cx="0" cy="24" r="8" fill={leafColor} />
      </svg>
    )
  }

  return (
    <svg width={size} height={size} viewBox="-110 -160 220 220">
      <ellipse cx="0" cy="50" rx="70" ry="10" fill="rgba(0,0,0,0.18)" />

      <rect x={-6} y={50 - trunkHeight} width="12" height={trunkHeight} rx="4" fill="#6b4a36" />

      {Array.from({ length: branches }).map((_, i) => {
        const dir = i % 2 === 0 ? 1 : -1
        const y = 50 - trunkHeight + 10 + i * (trunkHeight / (branches + 1))
        return (
          <line key={i} x1={0} y1={y} x2={dir * (18 + i * 3)} y2={y - 16} stroke="#6b4a36" strokeWidth={4} strokeLinecap="round" />
        )
      })}

      <motion.circle
        cx={0} cy={50 - trunkHeight - canopyRadius * 0.5} r={canopyRadius}
        fill={leafColor}
        initial={false}
        animate={{ r: canopyRadius }}
        transition={{ duration: 0.6 }}
      />
      <circle cx={-canopyRadius * 0.55} cy={50 - trunkHeight - canopyRadius * 0.2} r={canopyRadius * 0.6} fill={leafColor} opacity={0.9} />
      <circle cx={canopyRadius * 0.55} cy={50 - trunkHeight - canopyRadius * 0.2} r={canopyRadius * 0.6} fill={leafColor} opacity={0.9} />

      {golden && (
        <circle cx={0} cy={50 - trunkHeight - canopyRadius * 0.5} r={canopyRadius * 1.08} fill="none" stroke="#F2CB75" strokeWidth={1.5} opacity={0.5} />
      )}
      {magical && (
        <circle cx={0} cy={50 - trunkHeight - canopyRadius * 0.5} r={canopyRadius * 1.3} fill="none" stroke="#B9A0F5" strokeWidth={1} strokeDasharray="4 6" opacity={0.6} />
      )}

      {petals.map((i) => {
        const cx = (Math.random() - 0.5) * canopyRadius * 1.6
        const cy = 50 - trunkHeight - canopyRadius * 0.5 + (Math.random() - 0.5) * canopyRadius
        return <circle key={i} cx={cx} cy={cy} r={2.4} fill={BLOSSOM_COLOR} opacity={0.9} />
      })}

      {falling && showBlossoms && petals.slice(0, 5).map((i) => (
        <motion.circle
          key={`fall-${i}`}
          cx={(i - 2) * 14}
          cy={10}
          r={2.2}
          fill={BLOSSOM_COLOR}
          animate={{ cy: [10, 60], opacity: [1, 0], cx: [(i - 2) * 14, (i - 2) * 14 + 10] }}
          transition={{ duration: 4 + i, repeat: Infinity, delay: i * 0.8, ease: 'easeIn' }}
        />
      ))}
    </svg>
  )
}
