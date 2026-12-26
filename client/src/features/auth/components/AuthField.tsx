import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { ErrorText } from '@/components/ui/Field'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>
  /** Shows an animated green checkmark — e.g. once this field's own value is valid. */
  valid?: boolean
  error?: string
  /** Extra control rendered on the right, before the valid checkmark (e.g. a
   *  show/hide password toggle). */
  rightSlot?: ReactNode
  hint?: string
}

/**
 * The shared premium input treatment for every auth form field: left icon, animated
 * focus ring, optional trailing validity checkmark and an optional right-side control
 * slot. Built on the existing <ErrorText> primitive so error styling stays consistent
 * with the rest of the app; the input itself is bespoke (larger, icon-inset) for this
 * page's full-bleed layout.
 */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { label, icon: Icon, valid, error, rightSlot, hint, className, id, ...props },
  ref,
) {
  const fieldId = id ?? `auth-field-${label.toLowerCase().replace(/\s+/g, '-')}`
  return (
    <div>
      <label htmlFor={fieldId} className="block text-[12.5px] font-medium mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
        {label}
      </label>
      <div className="relative">
        <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 pointer-events-none" style={{ color: 'var(--color-text-secondary)' }} />
        <input
          ref={ref}
          id={fieldId}
          className={`w-full rounded-xl border pl-10 pr-10 py-3 text-[14px] outline-none transition-colors focus:ring-2 ${className ?? ''}`}
          style={{
            background: 'var(--color-bg-secondary)',
            borderColor: error ? 'var(--color-danger)' : 'var(--color-border)',
            color: 'var(--color-text)',
            ['--tw-ring-color' as string]: 'var(--color-primary)',
          }}
          aria-invalid={!!error}
          aria-describedby={error ? `${fieldId}-error` : undefined}
          {...props}
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          <AnimatePresence>
            {valid && !rightSlot && (
              <motion.span
                key="check"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                <CheckCircle2 className="h-4 w-4" style={{ color: 'var(--color-success)' }} />
              </motion.span>
            )}
          </AnimatePresence>
          {rightSlot}
        </div>
      </div>
      {hint && !error && <p className="mt-1 text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>{hint}</p>}
      {error && <span id={`${fieldId}-error`}><ErrorText>{error}</ErrorText></span>}
    </div>
  )
})
