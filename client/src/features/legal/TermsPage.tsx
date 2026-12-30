import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSeo } from '@/lib/hooks/useSeo'

export default function TermsPage() {
  useSeo({
    title: 'Terms and Conditions — Life OS 2027',
    description: 'The terms and conditions for using the Life OS 2027 personal productivity app.',
    path: '/terms',
  })

  return (
    <div className="min-h-screen px-4 py-12" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div className="max-w-[720px] mx-auto">
        <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] mb-8" style={{ color: 'var(--color-text-secondary)' }}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>
        <h1 className="text-[28px] mb-6" style={{ fontFamily: 'var(--font-display)' }}>Terms and Conditions</h1>
        <div className="space-y-5 text-[14px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
          <p>Last updated: {new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}.</p>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Using Life OS</h2>
            <p>
              Life OS is a personal productivity tool. You're responsible for the accuracy of the
              information you enter and for keeping your account credentials secure.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Demo mode</h2>
            <p>
              The interactive demo is provided to let you explore the product before creating an
              account. It uses fictional sample data only and is not a substitute for your own
              records.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>No guarantees</h2>
            <p>
              Life OS is provided as-is, without warranties of any kind. We make reasonable efforts
              to keep your data safe and available, but you should export a backup of anything
              important to you.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Changes</h2>
            <p>These terms may be updated from time to time as the product changes.</p>
          </section>
        </div>
      </div>
    </div>
  )
}
