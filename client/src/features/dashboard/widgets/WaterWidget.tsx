import { Droplets } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { WaterTracker } from '@/features/water/WaterTracker'

export function WaterWidget() {
  return (
    <WidgetCard title="Water" icon={Droplets} accent="var(--color-blue)">
      <WaterTracker compact />
    </WidgetCard>
  )
}
