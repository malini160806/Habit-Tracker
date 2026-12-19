import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, XCircle, Info, Sparkles } from 'lucide-react'
import { useEffect } from 'react'
import { useUiStore } from '@/lib/stores/uiStore'

const ICONS = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
  xp: Sparkles,
}

const COLORS: Record<string, string> = {
  success: 'var(--color-success)',
  error: 'var(--color-danger)',
  info: 'var(--color-blue)',
  xp: 'var(--color-secondary)',
}

function ToastItem({ id, message, variant, duration = 3200 }: { id: string; message: string; variant: keyof typeof ICONS; duration?: number }) {
  const dismissToast = useUiStore((s) => s.dismissToast)
  useEffect(() => {
    const t = setTimeout(() => dismissToast(id), duration)
    return () => clearTimeout(t)
  }, [id, duration, dismissToast])

  const Icon = ICONS[variant]

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40 }}
      className="flex items-center gap-2.5 rounded-xl border px-4 py-3 min-w-[240px] max-w-[340px]"
      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
    >
      <Icon className="h-4 w-4 shrink-0" style={{ color: COLORS[variant] }} />
      <p className="text-[13px]" style={{ color: 'var(--color-text)' }}>{message}</p>
    </motion.div>
  )
}

export function ToastHost() {
  const toasts = useUiStore((s) => s.toasts)
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 items-end">
      <AnimatePresence>
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} />
        ))}
      </AnimatePresence>
    </div>
  )
}
