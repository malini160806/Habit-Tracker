import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4">
      <div
        className="h-12 w-12 rounded-2xl grid place-items-center mb-3"
        style={{ background: 'var(--color-hover)', color: 'var(--color-primary)' }}
      >
        <Icon className="h-6 w-6" />
      </div>
      <p className="text-[14px] font-medium mb-1">{title}</p>
      {description && (
        <p className="text-[12.5px] max-w-[260px]" style={{ color: 'var(--color-text-secondary)' }}>
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
