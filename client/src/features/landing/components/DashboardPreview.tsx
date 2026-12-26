import { motion } from 'framer-motion'
import { Flame, Sparkles, CheckCircle2, Circle, TrendingUp, Droplets, Target, Wallet } from 'lucide-react'
import { ProgressRing } from '@/components/ui/ProgressRing'
import { CountUp } from './CountUp'

export type PreviewTab = 'dashboard' | 'habits' | 'goals' | 'analytics' | 'garden' | 'finance'

const TASKS = [
  { label: 'Morning workout', done: true },
  { label: 'Read 20 pages', done: true },
  { label: 'Drink enough water', done: false },
  { label: 'Practice coding', done: false },
]

const WEEK = [40, 65, 50, 80, 60, 90, 75]

/**
 * A realistic (fictional-data) recreation of the real in-app dashboard/habits/goals/
 * analytics/garden/finance views — reusing the same tokens, Card chrome and
 * ProgressRing component the authenticated app uses — so the landing page's preview
 * genuinely looks like Life OS rather than a generic mockup. Used by both the hero
 * (fixed to 'dashboard') and the interactive Product Preview tabs.
 */
export function DashboardPreview({ tab = 'dashboard' }: { tab?: PreviewTab }) {
  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
    >
      {/* Browser-window chrome */}
      <div className="flex items-center gap-1.5 px-4 py-3 border-b" style={{ borderColor: 'var(--color-border)' }}>
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--color-danger)' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--color-secondary)' }} />
        <span className="h-2.5 w-2.5 rounded-full" style={{ background: 'var(--color-success)' }} />
        <span className="ml-3 text-[11px] truncate" style={{ color: 'var(--color-text-secondary)' }}>
          app.lifeos2027.com/{tab === 'dashboard' ? 'today' : tab}
        </span>
      </div>

      <div className="p-4 md:p-5">
        {tab === 'dashboard' && <DashboardTab />}
        {tab === 'habits' && <HabitsTab />}
        {tab === 'goals' && <GoalsTab />}
        {tab === 'analytics' && <AnalyticsTab />}
        {tab === 'garden' && <GardenTab />}
        {tab === 'finance' && <FinanceTab />}
      </div>
    </div>
  )
}

function DashboardTab() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px]" style={{ color: 'var(--color-text-secondary)' }}>Saturday, 26 December</p>
          <p className="text-[17px] mt-0.5" style={{ fontFamily: 'var(--font-display)' }}>Good morning, Alex</p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <div className="text-center">
            <div className="flex items-center gap-1 justify-center" style={{ color: 'var(--color-secondary)' }}>
              <Flame className="h-3.5 w-3.5" />
              <span className="text-[14px]" style={{ fontFamily: 'var(--font-mono)' }}>14</span>
            </div>
            <p className="text-[9px]" style={{ color: 'var(--color-text-secondary)' }}>day streak</p>
          </div>
          <ProgressRing pct={75} size={52} stroke={5}>
            <span className="text-[11px]" style={{ fontFamily: 'var(--font-mono)' }}>75%</span>
          </ProgressRing>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
          <p className="text-[10.5px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>Today's priorities</p>
          <div className="space-y-1.5">
            {TASKS.map((t) => (
              <div key={t.label} className="flex items-center gap-1.5 text-[11.5px]">
                {t.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-success)' }} />
                ) : (
                  <Circle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-text-secondary)' }} />
                )}
                <span style={{ color: t.done ? 'var(--color-text-secondary)' : 'var(--color-text)', textDecoration: t.done ? 'line-through' : 'none' }}>
                  {t.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border p-3 flex flex-col items-center justify-center gap-1.5" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
          <Sparkles className="h-4 w-4" style={{ color: 'var(--color-primary)' }} />
          <p className="text-[13px]" style={{ fontFamily: 'var(--font-mono)' }}>Lv.5 · 1,850 XP</p>
          <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--color-hover)' }}>
            <div className="h-full rounded-full" style={{ width: '56%', background: 'linear-gradient(90deg, var(--color-primary), var(--color-blue))' }} />
          </div>
        </div>
      </div>

      <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
        <p className="text-[10.5px] mb-2 flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}>
          <TrendingUp className="h-3 w-3" /> This week
        </p>
        <div className="flex items-end gap-1.5 h-14">
          {WEEK.map((v, i) => (
            <motion.div
              key={i}
              className="flex-1 rounded-t-md"
              style={{ background: 'linear-gradient(180deg, var(--color-primary), var(--color-blue))' }}
              initial={{ height: 0 }}
              whileInView={{ height: `${v}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.06, ease: 'easeOut' }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function HabitsTab() {
  const habits = [
    { name: 'Wake up early', streak: 14, pct: 90, color: 'var(--color-secondary)' },
    { name: 'Meditation', streak: 9, pct: 70, color: 'var(--color-pink)' },
    { name: 'Deep work', streak: 21, pct: 95, color: 'var(--color-success)' },
    { name: 'Read 20 pages', streak: 6, pct: 60, color: 'var(--color-primary)' },
  ]
  return (
    <div className="space-y-2.5">
      {habits.map((h) => (
        <div key={h.name} className="flex items-center gap-3 rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
          <div className="h-9 w-9 rounded-lg grid place-items-center shrink-0" style={{ background: h.color, color: 'var(--color-bg)' }}>
            <Flame className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[12.5px] truncate">{h.name}</p>
            <div className="h-1.5 w-full rounded-full overflow-hidden mt-1" style={{ background: 'var(--color-hover)' }}>
              <div className="h-full rounded-full" style={{ width: `${h.pct}%`, background: h.color }} />
            </div>
          </div>
          <span className="text-[11px] shrink-0" style={{ color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>{h.streak}d</span>
        </div>
      ))}
    </div>
  )
}

function GoalsTab() {
  const goals = [
    { title: 'Ship the v2 launch', pct: 72 },
    { title: 'Run a 10k', pct: 65 },
    { title: 'Read 12 books this year', pct: 33 },
  ]
  return (
    <div className="space-y-3">
      {goals.map((g) => (
        <div key={g.title} className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-[12.5px] flex items-center gap-1.5"><Target className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />{g.title}</p>
            <span className="text-[11px]" style={{ color: 'var(--color-text-secondary)', fontFamily: 'var(--font-mono)' }}>{g.pct}%</span>
          </div>
          <div className="h-2 w-full rounded-full overflow-hidden" style={{ background: 'var(--color-hover)' }}>
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-pink))' }}
              initial={{ width: 0 }}
              whileInView={{ width: `${g.pct}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

function AnalyticsTab() {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2.5">
        {[{ l: 'Avg. completion', v: 82, suffix: '%' }, { l: 'Best streak', v: 21, suffix: 'd' }, { l: 'Focus hours', v: 38, suffix: 'h' }].map((s) => (
          <div key={s.l} className="rounded-xl border p-2.5 text-center" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
            <p className="text-[15px]" style={{ fontFamily: 'var(--font-mono)' }}><CountUp value={s.v} suffix={s.suffix} /></p>
            <p className="text-[9.5px] mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{s.l}</p>
          </div>
        ))}
      </div>
      <div className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
        <p className="text-[10.5px] mb-2" style={{ color: 'var(--color-text-secondary)' }}>Weekly comparison</p>
        <div className="flex items-end gap-1.5 h-16">
          {WEEK.map((v, i) => (
            <div key={i} className="flex-1 flex flex-col gap-0.5 justify-end h-full">
              <motion.div
                className="rounded-t-md"
                style={{ background: 'var(--color-primary-dim)' }}
                initial={{ height: 0 }}
                whileInView={{ height: `${Math.max(10, v - 20)}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
              />
              <motion.div
                className="rounded-t-md"
                style={{ background: 'var(--color-primary)' }}
                initial={{ height: 0 }}
                whileInView={{ height: `${v}%` }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, delay: i * 0.05 + 0.1 }}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function GardenTab() {
  return (
    <div className="space-y-3">
      <div className="relative rounded-xl border overflow-hidden h-36" style={{ borderColor: 'var(--color-border)', background: 'linear-gradient(180deg, color-mix(in srgb, var(--color-blue) 30%, var(--color-bg-secondary)), var(--color-bg-secondary))' }}>
        <div className="absolute bottom-0 inset-x-0 flex items-end justify-around px-3 pb-2 h-full">
          {['🌱', '🌿', '🌻', '🌳', '🌸'].map((e, i) => (
            <motion.span
              key={i}
              className="text-2xl"
              initial={{ y: 10, opacity: 0 }}
              whileInView={{ y: 0, opacity: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
            >
              {e}
            </motion.span>
          ))}
        </div>
      </div>
      <p className="text-[11.5px] text-center" style={{ color: 'var(--color-text-secondary)' }}>
        8 plants growing · 3 in full bloom this month
      </p>
    </div>
  )
}

function FinanceTab() {
  const rows = [
    { label: 'Salary', amount: '+₹85,000', positive: true },
    { label: 'Rent', amount: '−₹18,000', positive: false },
    { label: 'Index fund SIP', amount: '−₹15,000', positive: false },
    { label: 'Groceries', amount: '−₹4,200', positive: false },
  ]
  return (
    <div className="space-y-2.5">
      <div className="rounded-xl border p-3 flex items-center justify-between" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
        <span className="text-[11.5px] flex items-center gap-1.5" style={{ color: 'var(--color-text-secondary)' }}><Wallet className="h-3.5 w-3.5" /> This month's savings</span>
        <span className="text-[14px]" style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-success)' }}>₹47,800</span>
      </div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between rounded-lg px-3 py-2 text-[12px]" style={{ background: 'var(--color-bg-secondary)' }}>
          <span className="flex items-center gap-1.5"><Droplets className="h-3 w-3" style={{ color: 'var(--color-text-secondary)' }} />{r.label}</span>
          <span style={{ fontFamily: 'var(--font-mono)', color: r.positive ? 'var(--color-success)' : 'var(--color-text-secondary)' }}>{r.amount}</span>
        </div>
      ))}
    </div>
  )
}
