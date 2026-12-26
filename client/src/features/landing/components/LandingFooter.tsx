import { Link, useNavigate } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { ThemeToggle } from './ThemeToggle'

export function LandingFooter() {
  const navigate = useNavigate()
  const year = new Date().getFullYear()

  function goTo(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <footer className="px-4 pt-16 pb-8 border-t" style={{ borderColor: 'var(--color-border)' }}>
      <div className="max-w-[1100px] mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2 mb-3">
              <div
                className="h-7 w-7 rounded-lg grid place-items-center"
                style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--color-bg)' }} />
              </div>
              <span className="text-[13.5px]" style={{ fontFamily: 'var(--font-display)' }}>Life OS 2027</span>
            </div>
            <p className="text-[12.5px] leading-relaxed max-w-[220px]" style={{ color: 'var(--color-text-secondary)' }}>
              A calm, gamified home for your habits, goals and everyday growth.
            </p>
          </div>

          <FooterColumn title="Product">
            <button onClick={() => goTo('features')} className="text-left">Features</button>
            <button onClick={() => goTo('how-it-works')} className="text-left">How it works</button>
            <button onClick={() => navigate('/demo')} className="text-left">Interactive demo</button>
            <button onClick={() => goTo('cross-device')} className="text-left">Install application</button>
          </FooterColumn>

          <FooterColumn title="Account">
            <Link to="/login">Login</Link>
            <Link to="/register">Sign up</Link>
          </FooterColumn>

          <FooterColumn title="Information">
            <button onClick={() => goTo('faq')} className="text-left">FAQ</button>
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms and Conditions</Link>
          </FooterColumn>
        </div>

        <div className="flex flex-col-reverse sm:flex-row items-center justify-between gap-4 mt-12 pt-6 border-t text-[12px]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
          <p>© {year} Life OS 2027. All rights reserved.</p>
          <ThemeToggle />
        </div>
      </div>
    </footer>
  )
}

function FooterColumn({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[12px] uppercase tracking-[0.08em] mb-3" style={{ color: 'var(--color-text-secondary)' }}>{title}</p>
      <div className="flex flex-col gap-2.5 text-[13px]" style={{ color: 'var(--color-text-secondary)' }}>
        {children}
      </div>
    </div>
  )
}
