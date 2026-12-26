import { motion } from 'framer-motion'
import { UserPlus, Target, Repeat, Trophy } from 'lucide-react'
import { SectionHeading } from './SectionHeading'

const STEPS = [
  { icon: UserPlus, title: 'Create your account', description: 'Set up your personal workspace in minutes.' },
  { icon: Target, title: 'Choose your goals', description: 'Personalize your habits and daily priorities.' },
  { icon: Repeat, title: 'Build your routine', description: 'Complete daily actions and stay consistent.' },
  { icon: Trophy, title: 'Celebrate your growth', description: 'Track progress, earn rewards and grow your garden.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 px-4">
      <div className="max-w-[1100px] mx-auto">
        <SectionHeading eyebrow="How it works" title="Your better routine starts here." />

        <div className="relative grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-14">
          <div
            aria-hidden
            className="hidden lg:block absolute top-8 left-[12%] right-[12%] h-px"
            style={{ background: 'linear-gradient(90deg, transparent, var(--color-border), var(--color-border), transparent)' }}
          />
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.45, delay: i * 0.08 }}
              className="relative flex flex-col items-center text-center gap-3"
            >
              <div
                className="h-16 w-16 rounded-2xl grid place-items-center border relative z-10"
                style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
              >
                <step.icon className="h-6 w-6" style={{ color: 'var(--color-primary)' }} />
                <span
                  className="absolute -top-2 -right-2 h-5 w-5 rounded-full grid place-items-center text-[10px]"
                  style={{ background: 'var(--color-primary)', color: 'var(--color-bg)', fontFamily: 'var(--font-mono)' }}
                >
                  {i + 1}
                </span>
              </div>
              <p className="text-[14.5px]" style={{ fontFamily: 'var(--font-display)' }}>{step.title}</p>
              <p className="text-[12.5px] leading-relaxed max-w-[220px]" style={{ color: 'var(--color-text-secondary)' }}>{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
