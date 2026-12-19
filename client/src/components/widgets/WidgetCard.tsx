import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/Card'

export function WidgetCard({
  title,
  icon: Icon,
  action,
  children,
  accent,
}: {
  title: string
  icon?: LucideIcon
  action?: ReactNode
  children: ReactNode
  accent?: string
}) {
  return (
    <Card className="h-full flex flex-col">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4" style={{ color: accent ?? 'var(--color-primary)' }} />}
          <h3 className="text-[13.5px] font-medium">{title}</h3>
        </div>
        {action}
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </Card>
  )
}
