import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutDashboard, Sprout, Target, LineChart, Flower2, Wallet } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DashboardPreview, type PreviewTab } from './DashboardPreview'
import { SectionHeading } from './SectionHeading'

const TABS: { id: PreviewTab; label: string; icon: typeof LayoutDashboard; blurb: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, blurb: "Your whole day — priorities, habits, level and XP — at a glance." },
  { id: 'habits', label: 'Habits', icon: Sprout, blurb: 'Track streaks and completion at a glance, for every habit you keep.' },
  { id: 'goals', label: 'Goals', icon: Target, blurb: 'Break big ambitions into milestones and watch the progress bar move.' },
  { id: 'analytics', label: 'Analytics', icon: LineChart, blurb: 'Understand your own patterns with week-over-week comparisons.' },
  { id: 'garden', label: 'Garden', icon: Flower2, blurb: 'Every habit you keep helps something real-looking grow.' },
  { id: 'finance', label: 'Finance', icon: Wallet, blurb: 'See income, expenses and savings without opening a spreadsheet.' },
]

export function ProductPreview() {
  const [tab, setTab] = useState<PreviewTab>('dashboard')
  const navigate = useNavigate()
  const active = TABS.find((t) => t.id === tab)!

  return (
    <section id="explore" className="py-20 md:py-28 px-4">
      <div className="max-w-[1100px] mx-auto">
        <SectionHeading
          eyebrow="Explore"
          title="Everything you need to grow, in one place."
          description="From your morning routine to your biggest ambitions, Life OS helps you stay on track."
        />

        <div className="flex flex-wrap justify-center gap-2 mt-10 mb-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12.5px] transition-colors"
              style={{
                borderColor: tab === t.id ? 'var(--color-primary)' : 'var(--color-border)',
                background: tab === t.id ? 'color-mix(in srgb, var(--color-primary) 14%, var(--color-card))' : 'var(--color-card)',
                color: tab === t.id ? 'var(--color-text)' : 'var(--color-text-secondary)',
              }}
            >
              <t.icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          ))}
        </div>

        <div className="grid md:grid-cols-[1fr_1.3fr] gap-8 items-center">
          <div>
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.25 }}
              >
                <p className="text-[20px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>{active.label}</p>
                <p className="text-[14.5px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{active.blurb}</p>
              </motion.div>
            </AnimatePresence>
            <Button className="mt-6" onClick={() => navigate('/demo')}>Explore the full demo</Button>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25 }}
            >
              <DashboardPreview tab={tab} />
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  )
}
