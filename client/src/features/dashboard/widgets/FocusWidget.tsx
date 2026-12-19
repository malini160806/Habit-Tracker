import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WidgetCard } from '@/components/widgets/WidgetCard'
import { Button } from '@/components/ui/Button'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { todayFocusMinutes } from '@/lib/actions/focusActions'

export function FocusWidget() {
  const userId = useCurrentUserId()
  const [minutes, setMinutes] = useState(0)

  useEffect(() => {
    if (!userId) return
    todayFocusMinutes(userId).then(setMinutes)
  }, [userId])

  return (
    <WidgetCard title="Focus timer" icon={Timer}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[22px] font-[var(--font-mono)]">{minutes}<span className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}> min</span></p>
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>focused today</p>
        </div>
        <Link to="/focus"><Button size="sm">Start session</Button></Link>
      </div>
    </WidgetCard>
  )
}
