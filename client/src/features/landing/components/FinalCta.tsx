import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/Button'

export function FinalCta() {
  const navigate = useNavigate()

  return (
    <section className="px-4 py-20 md:py-28">
      <div
        className="max-w-[1100px] mx-auto rounded-3xl relative overflow-hidden px-6 py-16 md:py-24 text-center"
        style={{ background: 'linear-gradient(160deg, #0d1f16, #112a1d)' }}
      >
        <div
          aria-hidden
          className="absolute inset-0 opacity-50"
          style={{ background: 'radial-gradient(50% 50% at 50% 0%, rgba(145,206,170,0.25), transparent 70%)' }}
        />
        {['🌿', '🍃', '🌱'].map((e, i) => (
          <motion.span
            key={i}
            aria-hidden
            className="absolute text-3xl opacity-20 select-none"
            style={{ left: `${15 + i * 35}%`, top: i % 2 === 0 ? '12%' : '70%' }}
            animate={{ y: [0, -14, 0], rotate: [0, 8, 0] }}
            transition={{ duration: 6 + i, repeat: Infinity, ease: 'easeInOut' }}
          >
            {e}
          </motion.span>
        ))}

        <motion.h2
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative text-[30px] md:text-[42px] font-semibold tracking-tight"
          style={{ color: '#F0FDF4' }}
        >
          Your future self will thank you.
        </motion.h2>
        <p className="relative mt-4 text-[15px] md:text-[16px]" style={{ color: '#A4B9AD' }}>
          Start with one habit, one goal, one better day.
        </p>
        <div className="relative mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" onClick={() => navigate('/register')}>Create Your Free Account</Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => navigate('/demo')}
            style={{ background: 'rgba(255,255,255,0.08)', color: '#F0FDF4', border: '1px solid rgba(255,255,255,0.18)' }}
          >
            Try the Demo
          </Button>
        </div>
      </div>
    </section>
  )
}
