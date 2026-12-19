import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { PlantSvg } from './PlantSvg'
import { SKY_GRADIENTS, type Season, type TimeOfDay, type GardenPlant } from './gardenLogic'

const SEASON_GROUND: Record<Season, string> = {
  spring: '#4f8f5e',
  summer: '#3f8650',
  autumn: '#9c7a3e',
  winter: '#aab8c2',
}
const SEASON_HILL: Record<Season, string> = {
  spring: '#3c7a4c',
  summer: '#2f6e40',
  autumn: '#876231',
  winter: '#8fa0ab',
}

function useRandomPositions(count: number, seedKey: string) {
  return useMemo(() => {
    let seed = Array.from(seedKey).reduce((a, c) => a + c.charCodeAt(0), 0) + count * 7
    const rand = () => {
      seed = (seed * 9301 + 49297) % 233280
      return seed / 233280
    }
    return Array.from({ length: count }, () => rand())
  }, [count, seedKey])
}

export function GardenScene({
  plants,
  timeOfDay,
  season,
  height = 320,
  onPlantClick,
}: {
  plants: GardenPlant[]
  timeOfDay: TimeOfDay
  season: Season
  height?: number
  onPlantClick?: (habitId: string) => void
}) {
  const isNight = timeOfDay === 'night'
  const [skyTop, skyBottom] = SKY_GRADIENTS[timeOfDay]
  const butterflyPositions = useRandomPositions(timeOfDay === 'morning' || timeOfDay === 'afternoon' ? 3 : 0, 'bf')
  const birdPositions = useRandomPositions(timeOfDay === 'dawn' || timeOfDay === 'morning' ? 3 : 0, 'bird')
  const fireflyPositions = useRandomPositions(isNight ? 8 : 0, 'fly')
  const starPositions = useRandomPositions(isNight ? 40 : 0, 'star')
  const leafPositions = useRandomPositions(season === 'autumn' ? 10 : 0, 'leaf')

  return (
    <div className="relative w-full overflow-hidden rounded-2xl select-none" style={{ height }}>
      <svg viewBox="0 0 1000 400" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBottom} />
          </linearGradient>
          <linearGradient id="hillFar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={SEASON_HILL[season]} stopOpacity={0.55} />
            <stop offset="100%" stopColor={SEASON_HILL[season]} stopOpacity={0.75} />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="1000" height="400" fill="url(#sky)" />

        {isNight ? (
          <circle cx="820" cy="80" r="34" fill="#f1edff" opacity={0.95} />
        ) : (
          <circle cx="820" cy="80" r="46" fill={timeOfDay === 'evening' || timeOfDay === 'dawn' ? '#f2a265' : '#ffe08a'} opacity={0.9} />
        )}

        {starPositions.map((p, i) => (
          <circle key={i} cx={p * 1000} cy={(((i * 37) % 160) + 10)} r={Math.random() > 0.8 ? 1.6 : 0.9} fill="#fff" opacity={0.8} />
        ))}

        {/* far mountains */}
        <path d="M0,260 L120,170 L230,250 L340,150 L460,255 L600,160 L740,250 L860,190 L1000,250 L1000,400 L0,400 Z" fill="url(#hillFar)" />
        {/* rolling hills */}
        <path d="M0,300 C150,250 300,320 480,290 C650,265 800,320 1000,290 L1000,400 L0,400 Z" fill={SEASON_HILL[season]} opacity={0.85} />
        {/* grass foreground */}
        <path d="M0,340 C180,310 340,360 520,335 C700,312 850,350 1000,330 L1000,400 L0,400 Z" fill={SEASON_GROUND[season]} />

        {/* cottage */}
        <g transform="translate(120,255)">
          <rect x="-34" y="-10" width="68" height="46" rx="3" fill="#6b4a3a" />
          <polygon points="-42,-10 0,-46 42,-10" fill="#4a3528" />
          <rect x="-8" y="14" width="16" height="22" fill="#2f2420" />
          <rect x="-26" y="-2" width="14" height="14" fill={isNight ? '#ffd98a' : '#cfe6f5'} opacity={isNight ? 0.95 : 0.8} />
          <rect x="12" y="-2" width="14" height="14" fill={isNight ? '#ffd98a' : '#cfe6f5'} opacity={isNight ? 0.95 : 0.8} />
        </g>
      </svg>

      {/* clouds */}
      {(timeOfDay === 'morning' || timeOfDay === 'afternoon') && (
        <>
          <motion.div
            className="absolute top-[12%] h-6 w-20 rounded-full"
            style={{ background: 'rgba(255,255,255,0.75)' }}
            animate={{ x: ['-10%', '110%'] }}
            transition={{ duration: 46, repeat: Infinity, ease: 'linear' }}
          />
          <motion.div
            className="absolute top-[22%] h-5 w-14 rounded-full"
            style={{ background: 'rgba(255,255,255,0.6)' }}
            animate={{ x: ['110%', '-10%'] }}
            transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
          />
        </>
      )}

      {/* birds */}
      {birdPositions.map((p, i) => (
        <motion.div
          key={i}
          className="absolute text-[10px]"
          style={{ top: `${10 + p * 15}%` }}
          animate={{ x: ['-5%', '105%'] }}
          transition={{ duration: 18 + i * 4, repeat: Infinity, ease: 'linear', delay: i * 2 }}
        >
          <svg width="18" height="10" viewBox="0 0 18 10"><path d="M0,5 Q4.5,0 9,5 Q13.5,0 18,5" stroke="#2b2b2b" strokeWidth="1.4" fill="none" /></svg>
        </motion.div>
      ))}

      {/* butterflies */}
      {butterflyPositions.map((p, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ left: `${10 + p * 70}%`, top: `${55 + (i % 2) * 10}%` }}
          animate={{ y: [0, -14, 0], x: [0, 10, -6, 0] }}
          transition={{ duration: 5 + i, repeat: Infinity, ease: 'easeInOut' }}
        >
          <svg width="14" height="12" viewBox="0 0 14 12">
            <ellipse cx="4" cy="4" rx="4" ry="3" fill="#EBA8C4" />
            <ellipse cx="10" cy="4" rx="4" ry="3" fill="#F2CB75" />
            <ellipse cx="4" cy="9" rx="3" ry="2.2" fill="#EBA8C4" opacity={0.8} />
            <ellipse cx="10" cy="9" rx="3" ry="2.2" fill="#F2CB75" opacity={0.8} />
          </svg>
        </motion.div>
      ))}

      {/* fireflies */}
      {fireflyPositions.map((p, i) => (
        <motion.div
          key={i}
          className="absolute h-1.5 w-1.5 rounded-full"
          style={{ left: `${p * 90 + 5}%`, top: `${60 + ((i * 13) % 25)}%`, background: '#f2e9a8', boxShadow: '0 0 6px 2px rgba(242,233,168,0.8)' }}
          animate={{ opacity: [0.2, 1, 0.2], y: [0, -10, 0] }}
          transition={{ duration: 2.5 + (i % 4), repeat: Infinity, delay: i * 0.3 }}
        />
      ))}

      {/* falling leaves */}
      {leafPositions.map((p, i) => (
        <motion.div
          key={i}
          className="absolute h-2 w-2 rounded-full"
          style={{ left: `${p * 95}%`, top: '-5%', background: i % 2 === 0 ? '#c78a3f' : '#b5602f' }}
          animate={{ y: [0, height * 0.9], x: [0, 20, -10, 0], opacity: [1, 1, 0] }}
          transition={{ duration: 8 + (i % 5), repeat: Infinity, delay: i * 0.6, ease: 'linear' }}
        />
      ))}

      {/* plant row */}
      <div className="absolute bottom-0 inset-x-0 flex items-end gap-1 px-4 pb-3 overflow-x-auto">
        {plants.map((p) => (
          <button
            key={p.habit.id}
            onClick={() => onPlantClick?.(p.habit.id)}
            className="flex flex-col items-center shrink-0 px-2 group"
            title={`${p.habit.name} — ${p.stage.replace('-', ' ')}`}
          >
            <PlantSvg type={p.habit.plantType} stage={p.stage} highlight={p.completedOnDate} />
            <span
              className="mt-1 h-1.5 w-1.5 rounded-full"
              style={{ background: p.completedOnDate ? 'var(--color-success)' : 'rgba(255,255,255,0.35)' }}
            />
          </button>
        ))}
        {plants.length === 0 && (
          <p className="text-[12.5px] text-white/70 pb-2 px-2">Plant your first habit to grow this garden.</p>
        )}
      </div>
    </div>
  )
}
