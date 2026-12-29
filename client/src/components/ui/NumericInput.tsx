import { useEffect, useState, type ChangeEvent, type FocusEvent, type InputHTMLAttributes } from 'react'
import clsx from 'clsx'
import { ErrorText } from './Field'

const fieldStyle = {
  background: 'var(--color-bg-secondary)',
  borderColor: 'var(--color-border)',
  color: 'var(--color-text)',
}

/** Strips invalid characters and collapses redundant leading zeros ("007" -> "7"), without touching a value mid-decimal ("0.5" stays "0.5"). */
function sanitizeDraft(raw: string, allowDecimal: boolean, allowNegative: boolean): string {
  let out = ''
  let seenDot = false
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') { out += ch; continue }
    if (ch === '-' && allowNegative && out === '') { out += ch; continue }
    if (ch === '.' && allowDecimal && !seenDot) { seenDot = true; out += ch; continue }
  }

  const negative = out.startsWith('-')
  const body = negative ? out.slice(1) : out
  const [intPart, decPart] = body.split('.')
  const strippedInt = intPart.replace(/^0+(?=\d)/, '')
  const normalizedInt = strippedInt === '' && intPart !== '' ? '0' : strippedInt
  const rebuilt = decPart === undefined ? normalizedInt : `${normalizedInt}.${decPart}`
  return (negative ? '-' : '') + rebuilt
}

export interface NumericInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'> {
  /** Current committed value. `null`/`undefined` means empty. */
  value: number | null | undefined
  /** Fires whenever the draft resolves to a valid number, and with `null` when the field is cleared. Never fires `0` for an empty field. */
  onValueChange: (value: number | null) => void
  min?: number
  max?: number
  allowDecimal?: boolean
  allowNegative?: boolean
}

/**
 * Numeric text field that lets the user freely clear, retype, and paste while editing —
 * it never snaps an empty field back to 0. The value is kept as a string draft until it
 * resolves to a real number; min/max are only enforced (by clamping) on blur, so they
 * never interrupt typing.
 */
export function NumericInput({
  value, onValueChange, min, max, allowDecimal = true, allowNegative = (min ?? 0) < 0,
  className, ...props
}: NumericInputProps) {
  const [draft, setDraft] = useState(value == null ? '' : String(value))
  const [focused, setFocused] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!focused) setDraft(value == null ? '' : String(value))
  }, [value, focused])

  function rangeError(n: number): string | null {
    if (min != null && n < min) return `Minimum is ${min}`
    if (max != null && n > max) return `Maximum is ${max}`
    return null
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const sanitized = sanitizeDraft(e.target.value, allowDecimal, allowNegative)
    setDraft(sanitized)

    if (sanitized === '' || sanitized === '-' || sanitized === '.' || sanitized === '-.') {
      setError(null)
      onValueChange(null)
      return
    }

    const n = Number(sanitized)
    if (Number.isNaN(n)) {
      setError('Enter a valid number')
      return
    }
    setError(null)
    onValueChange(n)
  }

  function handleBlur(e: FocusEvent<HTMLInputElement>) {
    setFocused(false)
    if (draft === '' || draft === '-' || draft === '.' || draft === '-.') {
      setError(null)
      onValueChange(null)
      props.onBlur?.(e)
      return
    }
    const n = Number(draft)
    if (Number.isNaN(n)) {
      setDraft(value == null ? '' : String(value))
      setError(null)
      props.onBlur?.(e)
      return
    }
    const clamped = min != null && n < min ? min : max != null && n > max ? max : n
    setDraft(String(clamped))
    setError(rangeError(n))
    onValueChange(clamped)
    props.onBlur?.(e)
  }

  return (
    <div>
      <input
        {...props}
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        className={clsx('w-full rounded-lg border px-3 py-2 text-[13.5px] outline-none focus:ring-2', className)}
        style={{ ...fieldStyle, ['--tw-ring-color' as string]: 'var(--color-primary)' }}
        value={draft}
        onFocus={(e) => { setFocused(true); props.onFocus?.(e) }}
        onChange={handleChange}
        onBlur={handleBlur}
      />
      <ErrorText>{error ?? undefined}</ErrorText>
    </div>
  )
}
