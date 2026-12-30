import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useSeo } from '@/lib/hooks/useSeo'

export default function PrivacyPage() {
  useSeo({
    title: 'Privacy Policy — Life OS 2027',
    description: 'How Life OS 2027 stores, syncs and protects your habit, task and goal data.',
    path: '/privacy',
  })

  return (
    <div className="min-h-screen px-4 py-12" style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <div className="max-w-[720px] mx-auto">
        <Link to="/" className="inline-flex items-center gap-1.5 text-[13px] mb-8" style={{ color: 'var(--color-text-secondary)' }}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to home
        </Link>
        <h1 className="text-[28px] mb-6" style={{ fontFamily: 'var(--font-display)' }}>Privacy Policy</h1>
        <div className="space-y-5 text-[14px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
          <p>Last updated: {new Date().toLocaleDateString('en-GB', { year: 'numeric', month: 'long', day: 'numeric' })}.</p>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>What we store</h2>
            <p>
              Life OS stores your habits, tasks, goals and everything else you add directly in your
              browser, using IndexedDB. This works whether or not you ever create an account.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>If you create an account</h2>
            <p>
              Creating an account additionally stores your records in a cloud database so they can
              sync across your devices. Your password is hashed before storage — we never store it
              in plain text, and it is never written to your browser's local storage.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Demo mode</h2>
            <p>
              The interactive demo uses temporary, fictional sample data kept in an isolated local
              profile. It is never sent to our servers and is deleted as soon as you exit or finish
              the demo.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Third parties</h2>
            <p>
              This page loads fonts from Google Fonts, which involves a request to Google's servers.
              We do not use any analytics or advertising trackers.
            </p>
          </section>

          <section>
            <h2 className="text-[15px] mb-1.5" style={{ color: 'var(--color-text)' }}>Your data, your control</h2>
            <p>
              You can export a full backup of your data at any time from Settings, and delete your
              account and its cloud-stored data from the same place.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
