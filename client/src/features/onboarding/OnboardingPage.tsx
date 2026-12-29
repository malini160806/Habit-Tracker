import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, ArrowRight, ArrowLeft } from 'lucide-react'
import { Input, Label, Textarea } from '@/components/ui/Field'
import { NumericInput } from '@/components/ui/NumericInput'
import { Button } from '@/components/ui/Button'
import { TagListEditor } from '@/components/ui/TagListEditor'
import { DEFAULT_ONBOARDING, ALL_WIDGETS, type OnboardingData } from './onboardingTypes'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { db } from '@/lib/db/db'
import { DEFAULT_HABITS, seedDefaultHabits } from '@/lib/db/seed'
import { createId } from '@/lib/utils/id'

// Purely optional, click-to-add suggestions shown alongside the free-text habit
// input — never auto-selected and never saved unless the user adds them themselves.
const HABIT_SUGGESTIONS = [
  'Wake up early', 'Drink water', 'Exercise', 'Read', 'Meditate', 'Journal',
  'Sleep on time', 'Practice an instrument', 'Learn a language', 'Stretch',
]

const STEP_TITLES = [
  'Welcome', 'Your name', 'Your year', 'Top 5 goals', 'Habits to build', 'Habits to quit',
  'Daily rhythm', 'Water goal', 'Reading goal', 'Skills to learn', 'Career goals',
  'Financial goals', 'Your dashboard', 'All set',
]

export default function OnboardingPage() {
  const navigate = useNavigate()
  const userId = useCurrentUserId()
  const [step, setStep] = useState(0)
  const [data, setData] = useState<OnboardingData>(DEFAULT_ONBOARDING)
  const [saving, setSaving] = useState(false)

  const last = STEP_TITLES.length - 1
  const update = <K extends keyof OnboardingData>(key: K, value: OnboardingData[K]) =>
    setData((d) => ({ ...d, [key]: value }))

  async function finish(skippedRest = false) {
    if (!userId) return
    setSaving(true)
    const finalData = skippedRest ? data : data
    await db.userProfiles.update(userId, {
      name: finalData.name.trim() || 'Explorer',
      onboardingComplete: true,
      wakeTime: finalData.wakeTime,
      sleepTime: finalData.sleepTime,
      waterTargetMl: finalData.waterTargetMl,
      bookTargetPerYear: finalData.bookTargetPerYear,
      skillsToLearn: finalData.skillsToLearn,
      careerGoalsText: finalData.careerGoalsText,
      financeGoalsText: finalData.financeGoalsText,
      topGoals: finalData.topGoals.filter((g) => g.trim()),
      habitsToBuild: finalData.habitsToBuild,
      habitsToQuit: finalData.habitsToQuit,
      yearVision: finalData.yearVision,
    })

    const settings = await db.appSettings.where('userId').equals(userId).first()
    if (settings) {
      await db.appSettings.update(settings.id, { dashboardWidgetOrder: finalData.widgets })
    }

    // Only ever create habits the user actually typed in "Habits to build" — never a
    // silent fallback set. A user who skips this step (or types nothing that matches
    // a known default) gets a genuinely clean workspace with zero habits, per the
    // "no forced predefined content" principle.
    const matchedDefaults = DEFAULT_HABITS.filter((h) =>
      finalData.habitsToBuild.some((want) => h.name.toLowerCase().includes(want.toLowerCase()) || want.toLowerCase().includes(h.name.toLowerCase())),
    )
    if (matchedDefaults.length > 0) {
      await seedDefaultHabits(userId, matchedDefaults.map((h) => h.name))
    }

    for (const custom of finalData.habitsToBuild) {
      const alreadySeeded = matchedDefaults.some((h) => h.name.toLowerCase().includes(custom.toLowerCase()))
      if (!alreadySeeded) {
        await db.habits.add({
          id: createId(), userId, name: custom, category: 'Growth', icon: 'sprout', color: '#91CEAA',
          plantType: 'fern', frequency: 'daily', targetType: 'boolean', polarity: 'positive',
          archived: false, createdAt: new Date().toISOString(), sortOrder: 100,
        })
      }
    }

    for (const [i, goalTitle] of finalData.topGoals.filter((g) => g.trim()).entries()) {
      const now = new Date()
      await db.goals.add({
        id: createId(), userId, title: goalTitle, category: 'personal-growth', timeframe: 'yearly',
        year: now.getFullYear(), targetValue: 100, currentValue: 0, unit: '%',
        startDate: now.toISOString().slice(0, 10), deadline: `${now.getFullYear()}-12-31`,
        priority: i === 0 ? 'high' : 'medium', milestones: [], linkedHabitIds: [], archived: false, createdAt: now.toISOString(),
      })
    }

    setSaving(false)
    navigate('/today', { replace: true })
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10" style={{ background: 'var(--color-bg)' }}>
      <div className="w-full max-w-[560px]">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl grid place-items-center" style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-pink))' }}>
              <Sparkles className="h-5 w-5" style={{ color: 'var(--color-bg)' }} />
            </div>
            <p className="text-[15px]" style={{ fontFamily: 'var(--font-display)', color: 'var(--color-text)' }}>Life OS 2027</p>
          </div>
          {step < last && (
            <button onClick={() => finish(true)} className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
              Skip for now
            </button>
          )}
        </div>

        <div className="h-1 rounded-full overflow-hidden mb-8" style={{ background: 'var(--color-border)' }}>
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, var(--color-primary), var(--color-secondary))' }}
            animate={{ width: `${(step / last) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        <div
          className="rounded-2xl border p-7 md:p-8"
          style={{ background: 'var(--color-card)', borderColor: 'var(--color-border)', boxShadow: 'var(--shadow-soft)' }}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.22 }}
            >
              <p className="text-[12px] uppercase tracking-widest mb-1.5" style={{ color: 'var(--color-primary)' }}>
                Step {step + 1} of {STEP_TITLES.length}
              </p>
              <h2 className="text-[24px] mb-5" style={{ fontFamily: 'var(--font-display)' }}>{STEP_TITLES[step]}</h2>

              {step === 0 && (
                <p style={{ color: 'var(--color-text-secondary)' }}>
                  Let's set up your personal Life OS — a calm, gamified space for your habits, goals, and growth.
                  It takes about two minutes, and you can change anything later in Settings.
                </p>
              )}

              {step === 1 && (
                <div>
                  <Label>What's your name?</Label>
                  <Input autoFocus value={data.name} onChange={(e) => update('name', e.target.value)} placeholder="Your name" />
                </div>
              )}

              {step === 2 && (
                <div>
                  <Label>What do you want your year to look like?</Label>
                  <Textarea rows={4} value={data.yearVision} onChange={(e) => update('yearVision', e.target.value)} placeholder="Describe the year you're building toward..." />
                </div>
              )}

              {step === 3 && (
                <div className="space-y-2.5">
                  <Label>Your top five goals</Label>
                  {data.topGoals.map((g, i) => (
                    <Input
                      key={i}
                      value={g}
                      onChange={(e) => update('topGoals', data.topGoals.map((v, idx) => (idx === i ? e.target.value : v)))}
                      placeholder={`Goal ${i + 1}`}
                    />
                  ))}
                </div>
              )}

              {step === 4 && (
                <div>
                  <Label>What habits do you want to build?</Label>
                  <TagListEditor values={data.habitsToBuild} onChange={(v) => update('habitsToBuild', v)} placeholder="e.g. Read daily" />
                  <p className="text-[11.5px] mt-3 mb-1.5" style={{ color: 'var(--color-text-secondary)' }}>
                    Just suggestions — tap to add, or type your own above. Nothing here is added automatically.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {HABIT_SUGGESTIONS.filter((s) => !data.habitsToBuild.includes(s)).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => update('habitsToBuild', [...data.habitsToBuild, s])}
                        className="rounded-full border px-2.5 py-1 text-[11.5px]"
                        style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}
                      >
                        + {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div>
                  <Label>What habits do you want to quit?</Label>
                  <TagListEditor values={data.habitsToQuit} onChange={(v) => update('habitsToQuit', v)} placeholder="e.g. Late-night scrolling" />
                </div>
              )}

              {step === 6 && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Preferred wake-up time</Label>
                    <Input type="time" value={data.wakeTime} onChange={(e) => update('wakeTime', e.target.value)} />
                  </div>
                  <div>
                    <Label>Preferred sleep time</Label>
                    <Input type="time" value={data.sleepTime} onChange={(e) => update('sleepTime', e.target.value)} />
                  </div>
                </div>
              )}

              {step === 7 && (
                <div>
                  <Label>How much water do you want to drink daily? (ml)</Label>
                  <NumericInput
                    value={data.waterTargetMl}
                    onValueChange={(v) => update('waterTargetMl', v ?? data.waterTargetMl)}
                    min={500}
                    allowDecimal={false}
                  />
                </div>
              )}

              {step === 8 && (
                <div>
                  <Label>How many books do you want to read this year?</Label>
                  <NumericInput
                    value={data.bookTargetPerYear}
                    onValueChange={(v) => update('bookTargetPerYear', v ?? data.bookTargetPerYear)}
                    min={1}
                    allowDecimal={false}
                  />
                </div>
              )}

              {step === 9 && (
                <div>
                  <Label>What skills do you want to learn?</Label>
                  <TagListEditor values={data.skillsToLearn} onChange={(v) => update('skillsToLearn', v)} placeholder="e.g. System design" />
                </div>
              )}

              {step === 10 && (
                <div>
                  <Label>What are your career goals?</Label>
                  <Textarea rows={3} value={data.careerGoalsText} onChange={(e) => update('careerGoalsText', e.target.value)} />
                </div>
              )}

              {step === 11 && (
                <div>
                  <Label>What are your financial goals?</Label>
                  <Textarea rows={3} value={data.financeGoalsText} onChange={(e) => update('financeGoalsText', e.target.value)} />
                </div>
              )}

              {step === 12 && (
                <div>
                  <Label>Which dashboard widgets do you want?</Label>
                  <div className="grid grid-cols-2 gap-2 max-h-[280px] overflow-y-auto pr-1">
                    {ALL_WIDGETS.map((w) => (
                      <label key={w.id} className="flex items-center gap-2 text-[12.5px] rounded-lg px-2.5 py-2 cursor-pointer" style={{ background: 'var(--color-bg-secondary)' }}>
                        <input
                          type="checkbox"
                          checked={data.widgets.includes(w.id)}
                          onChange={(e) =>
                            update('widgets', e.target.checked ? [...data.widgets, w.id] : data.widgets.filter((id) => id !== w.id))
                          }
                        />
                        {w.label}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {step === 13 && (
                <p style={{ color: 'var(--color-text-secondary)' }}>
                  Your garden is ready to plant. Let's head to your personalized dashboard — every habit you complete
                  from here grows something real.
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="flex justify-between mt-8">
            <Button variant="ghost" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
            {step < last ? (
              <Button onClick={() => setStep((s) => Math.min(last, s + 1))}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={() => finish(false)} disabled={saving}>
                {saving ? 'Setting up...' : 'Enter Life OS'} <ArrowRight className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
