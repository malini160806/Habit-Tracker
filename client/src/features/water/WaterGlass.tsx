import { motion, AnimatePresence } from 'framer-motion'
import { useMemo } from 'react'

export function WaterGlass({ pct, pouring, size = 150 }: { pct: number; pouring: boolean; size?: number }) {
  const clamped = Math.min(100, Math.max(0, pct))
  const glassH = size * 1.15
  const glassW = size * 0.72
  const waterY = glassH * (1 - clamped / 100)

  const bubbles = useMemo(
    () => Array.from({ length: 5 }, (_, i) => ({ x: 10 + ((i * 37) % (glassW - 20)), delay: i * 0.6, dur: 2.4 + (i % 3) * 0.5 })),
    [glassW],
  )

  return (
    <div className="relative" style={{ width: size, height: glassH + size * 0.55 }}>
      {/* jug */}
      <AnimatePresence>
        {pouring && (
          <motion.div
            className="absolute left-1/2"
            style={{ top: -size * 0.1, originX: 0.15, originY: 0.9, marginLeft: -size * 0.2 }}
            initial={{ opacity: 0, rotate: 0, y: -10 }}
            animate={{ opacity: 1, rotate: -55, y: 0 }}
            exit={{ opacity: 0, rotate: 0 }}
            transition={{ duration: 0.4 }}
          >
            <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 60 60">
              <path d="M10,10 L40,10 L46,16 L46,50 Q46,54 42,54 L14,54 Q10,54 10,50 Z" fill="#6fb3e0" opacity={0.85} />
              <path d="M40,10 L50,6 L52,12 L46,16 Z" fill="#6fb3e0" opacity={0.85} />
              <rect x="14" y="16" width="28" height="30" rx="4" fill="#bfe3f5" opacity={0.5} />
            </svg>
            <motion.div
              className="absolute left-[85%] top-[70%] w-[3px] rounded-full"
              style={{ background: 'linear-gradient(#bfe3f5, #6fb3e0)' }}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: size * 0.75, opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.3 }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* glass */}
      <svg
        width={glassW}
        height={glassH}
        viewBox={`0 0 ${glassW} ${glassH}`}
        className="absolute bottom-0 left-1/2"
        style={{ marginLeft: -glassW / 2 }}
      >
        <defs>
          <clipPath id="glassClip">
            <path d={`M${glassW * 0.1},4 L${glassW * 0.9},4 L${glassW * 0.8},${glassH - 6} Q${glassW / 2},${glassH} ${glassW * 0.2},${glassH - 6} Z`} />
          </clipPath>
          <linearGradient id="waterGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8fc9ee" />
            <stop offset="100%" stopColor="#4f94c9" />
          </linearGradient>
        </defs>

        <g clipPath="url(#glassClip)">
          <rect x="0" y="0" width={glassW} height={glassH} fill="rgba(145,184,237,0.08)" />
          <motion.rect
            x={-glassW * 0.5}
            width={glassW * 2}
            height={glassH}
            fill="url(#waterGrad)"
            initial={false}
            animate={{ y: waterY }}
            transition={{ type: 'spring', stiffness: 90, damping: 16 }}
          />
          <motion.path
            d={`M${-glassW},6 C${-glassW * 0.5},0 0,12 ${glassW * 0.5},6 C${glassW},0 ${glassW * 1.5},12 ${glassW * 2},6 L${glassW * 2},40 L${-glassW},40 Z`}
            fill="#a9d8f2"
            opacity={0.55}
            initial={false}
            animate={{ y: waterY - 6, x: [0, -glassW * 0.5, 0] }}
            transition={{ y: { type: 'spring', stiffness: 90, damping: 16 }, x: { duration: 4, repeat: Infinity, ease: 'linear' } }}
          />

          {clamped > 0 &&
            bubbles.map((b, i) => (
              <motion.circle
                key={i}
                cx={b.x}
                r={2 + (i % 2)}
                fill="rgba(255,255,255,0.7)"
                initial={{ cy: glassH - 4, opacity: 0 }}
                animate={{ cy: [glassH - 4, waterY + 6], opacity: [0, 0.8, 0] }}
                transition={{ duration: b.dur, repeat: Infinity, delay: b.delay, ease: 'easeOut' }}
              />
            ))}

          {clamped > 15 && (
            <>
              <rect x={glassW * 0.3} y={waterY + 4} width="10" height="10" rx="2" fill="rgba(255,255,255,0.55)" transform={`rotate(12 ${glassW * 0.3} ${waterY + 4})`} />
              <rect x={glassW * 0.55} y={waterY + 10} width="9" height="9" rx="2" fill="rgba(255,255,255,0.45)" transform={`rotate(-8 ${glassW * 0.55} ${waterY + 10})`} />
            </>
          )}
        </g>

        <path
          d={`M${glassW * 0.1},4 L${glassW * 0.9},4 L${glassW * 0.8},${glassH - 6} Q${glassW / 2},${glassH} ${glassW * 0.2},${glassH - 6} Z`}
          fill="none"
          stroke="rgba(255,255,255,0.35)"
          strokeWidth={2}
        />
      </svg>

      {/* splash */}
      <AnimatePresence>
        {pouring && (
          <motion.div
            className="absolute left-1/2"
            style={{ top: waterY + glassH * 0.33, marginLeft: -6 }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1.4, 1.8] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, delay: 0.5 }}
          >
            <div className="h-3 w-3 rounded-full" style={{ background: 'rgba(191,227,245,0.7)' }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
