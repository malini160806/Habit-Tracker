import { motion } from 'framer-motion'
import { Laptop, Smartphone, RefreshCw, CheckCircle2, Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useInstallPrompt } from '@/lib/hooks/useInstallPrompt'
import { SectionHeading } from './SectionHeading'

const FACTS = [
  'Access your account across devices.',
  'Make progress while offline during active sessions.',
  'Synchronize supported changes when reconnected.',
  'Install Life OS as a PWA where supported.',
]

export function CrossDevice() {
  const { canInstall, install, installed, isIos } = useInstallPrompt()

  return (
    <section id="cross-device" className="py-20 md:py-28 px-4">
      <div className="max-w-[1100px] mx-auto grid md:grid-cols-2 gap-14 items-center">
        <div>
          <SectionHeading eyebrow="Cross-device" title="Your life stays in sync." />
          <ul className="mt-8 space-y-3">
            {FACTS.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-[14px]" style={{ color: 'var(--color-text-secondary)' }}>
                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" style={{ color: 'var(--color-success)' }} />
                {f}
              </li>
            ))}
          </ul>

          <div className="mt-7">
            {installed ? (
              <p className="text-[12.5px] flex items-center gap-1.5" style={{ color: 'var(--color-success)' }}>
                <CheckCircle2 className="h-4 w-4" /> Already installed on this device.
              </p>
            ) : canInstall ? (
              <Button onClick={() => void install()}>
                <Download className="h-4 w-4" /> Install App
              </Button>
            ) : isIos ? (
              <p className="text-[12.5px] max-w-[360px]" style={{ color: 'var(--color-text-secondary)' }}>
                On iPhone/iPad: open the Share menu in Safari and choose "Add to Home Screen".
              </p>
            ) : (
              <p className="text-[12.5px] max-w-[360px]" style={{ color: 'var(--color-text-secondary)' }}>
                Open Life OS in Chrome or Edge on Android or desktop, then choose "Install app" from the browser menu.
              </p>
            )}
          </div>
        </div>

        <div className="relative flex flex-col sm:flex-row items-center justify-center gap-5">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="rounded-2xl border p-3 w-full max-w-[210px]"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <div className="flex items-center gap-1.5 mb-2 text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
              <Laptop className="h-3.5 w-3.5" /> Desktop
            </div>
            <MiniHabitList />
          </motion.div>

          <motion.div
            animate={{ rotate: [0, 10, 0, -10, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="h-9 w-9 rounded-full grid place-items-center shrink-0 rotate-90 sm:rotate-0"
            style={{ background: 'var(--color-card)', border: '1px solid var(--color-border)' }}
          >
            <RefreshCw className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="rounded-2xl border p-3 w-full max-w-[150px]"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <div className="flex items-center gap-1.5 mb-2 text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>
              <Smartphone className="h-3.5 w-3.5" /> Mobile
            </div>
            <MiniHabitList compact />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

function MiniHabitList({ compact }: { compact?: boolean }) {
  const items = ['Wake up early', 'Meditation', 'Read 20 pages']
  return (
    <div className="space-y-1.5">
      {(compact ? items.slice(0, 2) : items).map((label) => (
        <div key={label} className="flex items-center gap-1.5 text-[10.5px]">
          <CheckCircle2 className="h-3 w-3 shrink-0" style={{ color: 'var(--color-success)' }} />
          <span className="truncate" style={{ color: 'var(--color-text-secondary)' }}>{label}</span>
        </div>
      ))}
    </div>
  )
}
