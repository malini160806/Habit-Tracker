import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCw, X } from 'lucide-react'
import { useRegisterSW } from 'virtual:pwa-register/react'

/** Surfaces the "prompt" half of the PWA's update strategy (see vite.config.ts's
 *  `registerType: 'prompt'` comment): a new build is downloaded and held waiting
 *  in the background, but never auto-applied, because an auto-reload can race
 *  the auth refresh-token rotation mid-session. This banner is what lets a real
 *  person actually discover and apply it — without it, every visitor (not just
 *  developers who know to hard-refresh) would stay on a stale build until they
 *  happened to close every tab of the site. */
export function UpdatePromptHost() {
  const [dismissed, setDismissed] = useState(false)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW()

  const visible = needRefresh && !dismissed

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          className="fixed bottom-4 left-4 z-[60] flex items-center gap-3 rounded-xl border px-4 py-3 max-w-[360px]"
          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          <RefreshCw className="h-4 w-4 shrink-0" style={{ color: 'var(--color-primary)' }} />
          <p className="text-[13px] flex-1" style={{ color: 'var(--color-text)' }}>
            A new version of Life OS is available.
          </p>
          <button
            onClick={() => updateServiceWorker(true)}
            className="text-[12.5px] font-medium rounded-lg px-2.5 py-1.5 shrink-0"
            style={{ background: 'var(--color-primary)', color: 'var(--color-bg)' }}
          >
            Refresh
          </button>
          <button onClick={() => setDismissed(true)} className="shrink-0 p-0.5" aria-label="Dismiss">
            <X className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
