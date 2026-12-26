import { motion } from 'framer-motion'

export type StrengthLevel = 0 | 1 | 2 | 3 | 4

const LABELS = ['Too short', 'Weak', 'Fair', 'Good', 'Strong']
const COLORS = ['var(--color-danger)', 'var(--color-danger)', 'var(--color-secondary)', 'var(--color-blue)', 'var(--color-success)']

/** The backend's only hard rule is a minimum of 8 characters (see register.dto.ts) —
 *  everything beyond that here is a helpful *suggestion*, never presented as required. */
export function scorePassword(password: string): StrengthLevel {
  if (password.length < 8) return 0
  let score = 1
  if (password.length >= 12) score++
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++
  return Math.min(score, 4) as StrengthLevel
}

export function PasswordStrength({ score, show }: { score: StrengthLevel; show: boolean }) {
  if (!show) return null
  return (
    <div className="mt-1.5">
      <div className="flex gap-1">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-1.5 flex-1 rounded-full overflow-hidden" style={{ background: 'var(--color-hover)' }}>
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: i < score ? '100%' : '0%' }}
              transition={{ duration: 0.3 }}
              style={{ background: COLORS[score] }}
            />
          </div>
        ))}
      </div>
      <p className="mt-1 text-[11px]" style={{ color: COLORS[score] }} aria-live="polite">
        {LABELS[score]}
        {score < 1 && <span style={{ color: 'var(--color-text-secondary)' }}> — needs at least 8 characters</span>}
      </p>
    </div>
  )
}
