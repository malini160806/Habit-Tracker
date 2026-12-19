import { forwardRef } from 'react'
import type { ButtonHTMLAttributes } from 'react'
import clsx from 'clsx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

const sizeClasses: Record<Size, string> = {
  sm: 'text-[12.5px] px-3 py-1.5 rounded-lg gap-1.5',
  md: 'text-[13.5px] px-4 py-2.5 rounded-xl gap-2',
  lg: 'text-[15px] px-5 py-3 rounded-xl gap-2',
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className, style, ...props }, ref) => {
    const base = 'inline-flex items-center justify-center font-medium transition-all active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none'

    const variantStyle: Record<Variant, React.CSSProperties> = {
      primary: { background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))', color: 'var(--color-bg)' },
      secondary: { background: 'var(--color-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border)' },
      ghost: { color: 'var(--color-text-secondary)' },
      danger: { background: 'var(--color-danger)', color: 'var(--color-bg)' },
    }

    return (
      <button
        ref={ref}
        className={clsx(base, sizeClasses[size], variant === 'ghost' && 'hover:bg-[var(--color-hover)]', className)}
        style={{ ...variantStyle[variant], ...style }}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
