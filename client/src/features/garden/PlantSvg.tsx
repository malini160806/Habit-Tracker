import { motion } from 'framer-motion'
import type { GrowthStage, PlantType } from '@/lib/db/types'
import { stageIndex } from './gardenLogic'

const PLANT_COLORS: Record<PlantType, { petal: string; center: string; leaf: string }> = {
  lavender: { petal: '#B9A0F5', center: '#8B74C9', leaf: '#7FAF8C' },
  sunflower: { petal: '#F2CB75', center: '#8A5A2E', leaf: '#7FAF8C' },
  lotus: { petal: '#EBA8C4', center: '#D97FA8', leaf: '#6FB08A' },
  bluebell: { petal: '#91B8ED', center: '#5E8FC9', leaf: '#7FAF8C' },
  'cherry-blossom': { petal: '#F4B6CE', center: '#E88FB0', leaf: '#8FAF7F' },
  moonflower: { petal: '#F7F5FF', center: '#CFC9E8', leaf: '#6E8F7A' },
  rose: { petal: '#E38B9F', center: '#B9536E', leaf: '#6FA07A' },
  fern: { petal: '#9FCBAE', center: '#6FA07A', leaf: '#6FA07A' },
}

function FlowerHead({ type, size, color }: { type: PlantType; size: number; color: { petal: string; center: string } }) {
  const petals = type === 'sunflower' ? 10 : type === 'lotus' ? 8 : 6
  if (type === 'fern') return null
  return (
    <g>
      {Array.from({ length: petals }).map((_, i) => {
        const angle = (360 / petals) * i
        return (
          <ellipse
            key={i}
            cx={0}
            cy={-size * 0.55}
            rx={size * 0.32}
            ry={size * 0.58}
            fill={color.petal}
            opacity={0.95}
            transform={`rotate(${angle})`}
          />
        )
      })}
      <circle cx={0} cy={0} r={size * 0.32} fill={color.center} />
    </g>
  )
}

export function PlantSvg({
  type,
  stage,
  height = 84,
  highlight = false,
}: {
  type: PlantType
  stage: GrowthStage
  height?: number
  highlight?: boolean
}) {
  const colors = PLANT_COLORS[type]
  const idx = stageIndex(stage)
  const stemHeight = 8 + idx * 11
  const leafCount = Math.min(idx, 4)
  const flowerSize = idx >= 4 ? 10 + (idx - 4) * 6 : 0

  return (
    <motion.svg
      width={height * 0.8}
      height={height}
      viewBox={`-40 -90 80 100`}
      initial={false}
      animate={highlight ? { scale: [1, 1.12, 1] } : { scale: 1 }}
      transition={{ duration: 0.6 }}
    >
      <ellipse cx={0} cy={6} rx={22} ry={6} fill="rgba(0,0,0,0.18)" />

      {idx === 0 ? (
        <circle cx={0} cy={0} r={4} fill={colors.leaf} />
      ) : (
        <g>
          <motion.line
            x1={0} y1={0} x2={0} y2={-stemHeight}
            stroke={colors.leaf} strokeWidth={3} strokeLinecap="round"
            initial={false}
            animate={{ y2: -stemHeight }}
            transition={{ duration: 0.5 }}
          />
          {Array.from({ length: leafCount }).map((_, i) => {
            const y = -6 - i * (stemHeight / (leafCount + 1))
            const dir = i % 2 === 0 ? 1 : -1
            return (
              <ellipse
                key={i}
                cx={dir * 9}
                cy={y}
                rx={9}
                ry={4.5}
                fill={colors.leaf}
                transform={`rotate(${dir * 25} ${dir * 9} ${y})`}
              />
            )
          })}
          {flowerSize > 0 && (
            <g transform={`translate(0 ${-stemHeight})`}>
              <FlowerHead type={type} size={flowerSize} color={colors} />
            </g>
          )}
          {idx >= 3 && flowerSize === 0 && (
            <circle cx={0} cy={-stemHeight} r={5} fill={colors.center} />
          )}
        </g>
      )}
    </motion.svg>
  )
}
