import { motion } from 'framer-motion'
import {
  Flame, CheckCircle2, Circle, Target, Droplets, Wallet, GraduationCap,
  NotebookPen, Timer, CloudCog,
} from 'lucide-react'
import { SectionHeading } from './SectionHeading'

const HEATMAP = Array.from({ length: 35 }, (_, i) => (i * 37 + 11) % 100)

export function FeaturesBento() {
  return (
    <section id="features" className="py-20 md:py-28 px-4">
      <div className="max-w-[1180px] mx-auto">
        <SectionHeading eyebrow="Features" title="One workspace. Every part of your life." />

        <div className="grid grid-cols-1 md:grid-cols-6 gap-4 mt-12">
          {/* Habits — wide */}
          <BentoCard className="md:col-span-4" title="Small habits. Big changes." description="Build consistency and watch your streaks grow, day after day.">
            <div className="flex items-end gap-6">
              <div className="grid grid-cols-7 gap-1">
                {HEATMAP.map((v, i) => (
                  <motion.div
                    key={i}
                    className="h-3 w-3 rounded-[3px]"
                    style={{ background: v > 70 ? 'var(--color-success)' : v > 40 ? 'color-mix(in srgb, var(--color-success) 55%, var(--color-hover))' : 'var(--color-hover)' }}
                    initial={{ opacity: 0, scale: 0.6 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.01 }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5 text-[13px] shrink-0" style={{ color: 'var(--color-secondary)' }}>
                <Flame className="h-4 w-4" />
                <span style={{ fontFamily: 'var(--font-mono)' }}>21-day streak</span>
              </div>
            </div>
          </BentoCard>

          {/* Tasks — narrow */}
          <BentoCard className="md:col-span-2" title="Make today count." description="A focused daily checklist with priorities and progress.">
            <div className="space-y-1.5">
              {[{ l: 'Plan the week', d: true }, { l: 'Submit report', d: true }, { l: 'Gym session', d: false }].map((t) => (
                <div key={t.l} className="flex items-center gap-1.5 text-[11.5px]">
                  {t.d ? <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--color-success)' }} /> : <Circle className="h-3.5 w-3.5" style={{ color: 'var(--color-text-secondary)' }} />}
                  <span style={{ color: t.d ? 'var(--color-text-secondary)' : 'var(--color-text)', textDecoration: t.d ? 'line-through' : 'none' }}>{t.l}</span>
                </div>
              ))}
              <div className="h-1.5 w-full rounded-full overflow-hidden mt-2" style={{ background: 'var(--color-hover)' }}>
                <div className="h-full rounded-full" style={{ width: '66%', background: 'var(--color-primary)' }} />
              </div>
            </div>
          </BentoCard>

          {/* Goals — narrow */}
          <BentoCard className="md:col-span-2" title="Turn ambitions into achievements." description="Milestones that keep big goals moving forward.">
            <div className="flex items-center gap-1.5">
              {['Design', 'Build', 'Launch'].map((m, i) => (
                <div key={m} className="flex-1 text-center">
                  <div className="h-1.5 rounded-full mb-1.5" style={{ background: i < 2 ? 'var(--color-primary)' : 'var(--color-hover)' }} />
                  <p className="text-[10px]" style={{ color: 'var(--color-text-secondary)' }}>{m}</p>
                </div>
              ))}
            </div>
            <p className="text-[12px] mt-2 flex items-center gap-1" style={{ color: 'var(--color-text-secondary)' }}><Target className="h-3 w-3" /> 2 of 3 milestones done</p>
          </BentoCard>

          {/* Analytics — wide */}
          <BentoCard className="md:col-span-4" title="Understand your progress." description="Weekly comparisons that surface your real patterns, not just totals.">
            <div className="flex items-end gap-1.5 h-16">
              {[35, 55, 40, 70, 50, 85, 65].map((v, i) => (
                <motion.div
                  key={i}
                  className="flex-1 rounded-t-md"
                  style={{ background: 'linear-gradient(180deg, var(--color-blue), var(--color-primary))' }}
                  initial={{ height: 0 }}
                  whileInView={{ height: `${v}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.05, duration: 0.5 }}
                />
              ))}
            </div>
          </BentoCard>

          <SmallFeature icon={Droplets} color="var(--color-blue)" title="Take care of yourself." description="Water, sleep, mood and meditation, tracked together." />
          <SmallFeature icon={Wallet} color="var(--color-success)" title="Know where your money goes." description="Budgets, expenses and savings progress, at a glance." />
          <SmallFeature icon={GraduationCap} color="var(--color-pink)" title="Keep learning. Keep growing." description="DSA practice, your bookshelf and placement prep." />
          <SmallFeature icon={NotebookPen} color="var(--color-secondary)" title="A little space for your thoughts." description="A calm daily journal with mood and gratitude." />
          <SmallFeature icon={Timer} color="var(--color-primary)" title="Protect your focus." description="A Pomodoro timer built right into your day." />
          <SmallFeature icon={CloudCog} color="var(--color-blue)" title="Your progress goes wherever you go." description="Cloud sync across every device, with offline recovery." />
        </div>
      </div>
    </section>
  )
}

function BentoCard({ className, title, description, children }: { className?: string; title: string; description: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.45 }}
      className={`rounded-2xl border p-5 flex flex-col gap-4 ${className ?? ''}`}
      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}
    >
      <div>
        <p className="text-[15.5px] mb-1" style={{ fontFamily: 'var(--font-display)' }}>{title}</p>
        <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{description}</p>
      </div>
      {children}
    </motion.div>
  )
}

function SmallFeature({ icon: Icon, color, title, description }: { icon: typeof Droplets; color: string; title: string; description: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.45 }}
      className="md:col-span-2 rounded-2xl border p-5 flex flex-col gap-3"
      style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)' }}
    >
      <div className="h-9 w-9 rounded-xl grid place-items-center" style={{ background: 'color-mix(in srgb, ' + color + ' 20%, transparent)' }}>
        <Icon className="h-4.5 w-4.5" style={{ color }} />
      </div>
      <div>
        <p className="text-[14px] mb-1" style={{ fontFamily: 'var(--font-display)' }}>{title}</p>
        <p className="text-[12.5px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{description}</p>
      </div>
    </motion.div>
  )
}
