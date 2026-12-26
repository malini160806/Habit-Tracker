import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { Sparkles, Flame, CheckCircle2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { DashboardPreview } from './DashboardPreview'

export function Hero() {
  const navigate = useNavigate()

  return (
    <section id="home" className="relative overflow-hidden pt-28 pb-20 md:pt-36 md:pb-28 px-4">
      {/* Ambient background lighting — soft, slow, no particle overload. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
        style={{
          background:
            'radial-gradient(60% 50% at 20% 10%, color-mix(in srgb, var(--color-primary) 22%, transparent), transparent 70%), ' +
            'radial-gradient(55% 45% at 85% 15%, color-mix(in srgb, var(--color-blue) 18%, transparent), transparent 70%), ' +
            'var(--color-bg)',
        }}
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-[0.25]"
        style={{
          backgroundImage: 'radial-gradient(color-mix(in srgb, var(--color-text) 25%, transparent) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)',
        }}
      />

      <div className="max-w-[1240px] mx-auto grid lg:grid-cols-2 gap-14 items-center">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12px] mb-6"
            style={{ borderColor: 'var(--color-border)', background: 'var(--color-card)', color: 'var(--color-text-secondary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-primary)' }} />
            Your personal growth companion
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="text-[40px] leading-[1.08] md:text-[56px] font-semibold tracking-tight"
            style={{ color: 'var(--color-text)' }}
          >
            Build better habits.
            <br />
            Grow a{' '}
            <span className="relative inline-block" style={{ fontFamily: 'var(--font-display)', fontStyle: 'italic', color: 'var(--color-success)' }}>
              better you
              <svg className="absolute left-0 -bottom-1.5 w-full" height="8" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden>
                <path d="M2 5.5 C 50 0, 150 0, 198 5.5" stroke="var(--color-success)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            .
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="mt-6 text-[16px] md:text-[18px] max-w-[460px] leading-relaxed"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Organize your days, achieve your goals and turn small daily actions into
            meaningful progress. Your entire personal life, beautifully organized in
            one place.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <Button size="lg" className="group" onClick={() => navigate('/register')}>
              Get Started Free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Button>
            <Button variant="secondary" size="lg" onClick={() => navigate('/demo')}>
              Try Interactive Demo
            </Button>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.32 }}
            className="mt-4 text-[12.5px]"
            style={{ color: 'var(--color-text-secondary)' }}
          >
            Start in minutes. No credit card required.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="relative"
        >
          <div
            aria-hidden
            className="absolute -inset-10 -z-10 rounded-[40px] opacity-70 blur-2xl"
            style={{ background: 'radial-gradient(circle, color-mix(in srgb, var(--color-success) 25%, transparent), transparent 70%)' }}
          />

          <DashboardPreview tab="dashboard" />

          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.6 }}
            className="hidden sm:flex absolute -top-5 -right-4 md:-right-8 rounded-xl border px-3 py-2 text-[11.5px] items-center gap-1.5"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-secondary)' }} />
            <span style={{ fontFamily: 'var(--font-mono)' }}>+50 XP earned</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.75 }}
            className="hidden sm:flex absolute -bottom-5 -left-4 md:-left-8 rounded-xl border px-3 py-2 text-[11.5px] items-center gap-1.5"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--color-secondary)' }} />
            14-day streak
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.9 }}
            className="hidden md:flex absolute top-1/3 -left-10 rounded-xl border px-3 py-2 text-[11.5px] items-center gap-1.5"
            style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" style={{ color: 'var(--color-success)' }} />
            3 of 4 habits done
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
