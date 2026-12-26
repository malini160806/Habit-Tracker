import { LandingNav } from './components/LandingNav'
import { ScrollProgress } from './components/ScrollProgress'
import { BackToTop } from './components/BackToTop'
import { Hero } from './components/Hero'
import { ProductPreview } from './components/ProductPreview'
import { FeaturesBento } from './components/FeaturesBento'
import { GardenStory } from './components/GardenStory'
import { HowItWorks } from './components/HowItWorks'
import { CrossDevice } from './components/CrossDevice'
import { Faq } from './components/Faq'
import { FinalCta } from './components/FinalCta'
import { LandingFooter } from './components/LandingFooter'

/**
 * The public front door at "/" for a visitor who hasn't signed in, registered, or
 * continued as guest yet (see RootRedirect.tsx). Fully self-contained — no auth, no
 * Dexie writes beyond what Bootstrap already sets up for every session — so it's
 * safe to render before any account choice has been made.
 */
export default function LandingPage() {
  return (
    <div style={{ background: 'var(--color-bg)', color: 'var(--color-text)' }}>
      <ScrollProgress />
      <LandingNav />
      <main>
        <Hero />
        <FeaturesBento />
        <GardenStory />
        <HowItWorks />
        <ProductPreview />
        <CrossDevice />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
      <BackToTop />
    </div>
  )
}
