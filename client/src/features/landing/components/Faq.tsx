import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { SectionHeading } from './SectionHeading'
import { useJsonLd } from '@/lib/hooks/useJsonLd'

const FAQS: { q: string; a: string }[] = [
  { q: 'What is Life OS?', a: 'A personal productivity workspace that combines habits, tasks and goals with a gamified "garden" — your consistency is what makes it grow.' },
  { q: 'Is Life OS free to use?', a: 'Yes — creating an account and using the app is free.' },
  { q: 'Do I need an account?', a: "No. Life OS works fully offline as a guest on this device, with no account required. Creating one adds cross-device sync and backup." },
  { q: 'Can I try Life OS before registering?', a: 'Yes — choose "Try Interactive Demo" from the homepage. It opens the real dashboard pre-filled with sample data, with no sign-up required.' },
  { q: 'Can I use Life OS on my mobile?', a: 'Yes, the interface is fully responsive, and the app can be installed to your home screen as a Progressive Web App on supported devices.' },
  { q: 'Does Life OS work offline?', a: "Yes — it's built offline-first on IndexedDB, so habits, tasks and everything else keep working without a connection. Signed-in accounts sync automatically once you're back online." },
  { q: 'Can I access my progress on multiple devices?', a: "Yes, once you create an account — your data syncs to any device you sign into. A guest profile's data stays local to the device it was created on unless you sign up and migrate it." },
  { q: 'How is my information stored?', a: 'Always locally in your browser (IndexedDB). If you create an account, it is also stored in a cloud database to make sync possible — only ever used to sync your own account.' },
  { q: 'Can I export my personal data?', a: 'Yes — Settings includes a full data export so you always have a local backup of everything.' },
  { q: 'What happens to my demo data?', a: 'Nothing real happens to it — it lives in an isolated, temporary profile and is deleted as soon as you exit or finish the demo. It is never linked to a real account.' },
  { q: 'How do I reset my password?', a: "Self-service email password reset isn't available in this build yet. If you're locked out of an account, reach out for help directly." },
  { q: 'Can I install Life OS as an application?', a: 'Yes, as a Progressive Web App — look for "Install app" in your browser menu on Chrome/Edge (Android or desktop), or "Add to Home Screen" from the Safari share menu on iOS.' },
]

export function Faq() {
  const [open, setOpen] = useState<number | null>(0)

  useJsonLd(
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: FAQS.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
    'faq-page'
  )

  return (
    <section id="faq" className="py-20 md:py-28 px-4">
      <div className="max-w-[760px] mx-auto">
        <SectionHeading eyebrow="FAQ" title="Questions, answered." />

        <div className="mt-10 space-y-2.5">
          {FAQS.map((item, i) => {
            const isOpen = open === i
            return (
              <div
                key={item.q}
                className="rounded-xl border overflow-hidden"
                style={{ borderColor: 'var(--color-border)', background: 'var(--color-card)' }}
              >
                <button
                  type="button"
                  onClick={() => setOpen(isOpen ? null : i)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left text-[14px]"
                >
                  {item.q}
                  <ChevronDown
                    className="h-4 w-4 shrink-0 transition-transform"
                    style={{ transform: isOpen ? 'rotate(180deg)' : 'none', color: 'var(--color-text-secondary)' }}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 text-[13px] leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
