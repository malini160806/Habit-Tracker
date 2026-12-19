import type { HTMLAttributes } from 'react'
import clsx from 'clsx'

export function Card({ className, style, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx('rounded-2xl border p-5', className)}
      style={{
        background: 'var(--color-card)',
        borderColor: 'var(--color-border)',
        boxShadow: 'var(--shadow-soft)',
        ...style,
      }}
      {...props}
    />
  )
}
