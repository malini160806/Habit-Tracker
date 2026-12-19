import { Link } from 'react-router-dom'
import { Trees } from 'lucide-react'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { TreeSvg } from '@/features/forest/TreeSvg'
import { useCurrentUser } from '@/lib/hooks/useCurrentUser'
import { xpProgress } from '@/lib/xp'

export function TreeWidget() {
  const user = useCurrentUser()
  const progress = xpProgress(user?.xp ?? 0)

  return (
    <WidgetCard title="Virtual tree" icon={Trees}>
      <Link to="/forest" className="flex flex-col items-center">
        <TreeSvg level={progress.current.level} size={110} />
        <p className="text-[12px] mt-1">{progress.current.name}</p>
        <p className="text-[10.5px]" style={{ color: 'var(--color-text-secondary)' }}>Level {progress.current.level}</p>
      </Link>
    </WidgetCard>
  )
}
