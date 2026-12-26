import { useState } from 'react'
import { Wand2, LayoutTemplate, FilePlus2, ArrowLeft, RotateCcw } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Textarea } from '@/components/ui/Field'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import { useWorkspace } from '@/lib/hooks/useWorkspace'
import { createModuleDefinition } from '@/lib/actions/moduleActions'
import {
  generateModuleFromDescription, generateBlankModule, generateModuleFromTemplate, listTemplates,
  type GeneratedModule,
} from '@/lib/moduleEngine/generateTemplate'
import { moduleDefinitionDraftSchema, type ModuleDefinitionDraft } from '@/lib/moduleEngine/schema'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'
import { ModuleConfigEditor } from './ModuleConfigEditor'

type Step = 'choose' | 'describe' | 'template' | 'preview'

export function CreateModuleModal() {
  const open = useUiStore((s) => s.createModuleOpen)
  const close = useUiStore((s) => s.closeCreateModule)
  const defaultSectionId = useUiStore((s) => s.createModuleSectionId)
  const pushToast = useUiStore((s) => s.pushToast)
  const userId = useCurrentUserId()
  const { sections } = useWorkspace()

  const [step, setStep] = useState<Step>('choose')
  const [description, setDescription] = useState('')
  const [generated, setGenerated] = useState<GeneratedModule | null>(null)
  const [draft, setDraft] = useState<ModuleDefinitionDraft | null>(null)
  const [sectionId, setSectionId] = useState<string | null>(defaultSectionId)
  const [submitting, setSubmitting] = useState(false)

  function reset() {
    setStep('choose'); setDescription(''); setGenerated(null); setDraft(null); setSectionId(defaultSectionId)
  }

  function handleClose() {
    reset()
    close()
  }

  function applyGenerated(g: GeneratedModule) {
    setGenerated(g)
    setDraft(g.draft)
    // Best-effort: if an existing custom section's title matches the archetype's
    // suggested group, pre-select it; otherwise leave unsectioned rather than
    // silently creating a section the user didn't ask for.
    const match = sections.find((s) => s.title.toLowerCase() === g.sectionTitle.toLowerCase())
    if (match) setSectionId(match.id)
    setStep('preview')
  }

  function runDescribe() {
    if (!description.trim()) return
    applyGenerated(generateModuleFromDescription(description))
  }

  async function handleCreate() {
    if (!userId || !draft) return
    const parsed = moduleDefinitionDraftSchema.safeParse(draft)
    if (!parsed.success) {
      pushToast({ message: parsed.error.issues[0]?.message ?? 'Please fix the module configuration', variant: 'error' })
      return
    }
    setSubmitting(true)
    try {
      await createModuleDefinition(userId, parsed.data, sectionId)
      pushToast({ message: `${parsed.data.name} created`, variant: 'success' })
      handleClose()
    } finally {
      setSubmitting(false)
    }
  }

  const templates = listTemplates()

  return (
    <Modal open={open} onClose={handleClose} title={step === 'choose' ? 'Create a module' : undefined} maxWidth="640px">
      {step === 'choose' && (
        <div className="space-y-3">
          <div>
            <h3 className="text-[16px] mb-1" style={{ fontFamily: 'var(--font-display)' }}>What would you like to track or manage?</h3>
            <p className="text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>Build your own corner of Life OS — however you choose, you'll preview and can edit everything before it's created.</p>
          </div>

          <OptionCard
            icon={<Wand2 className="h-5 w-5" />}
            title="Describe what you want"
            description="Tell us what you're trying to achieve or organize — we'll generate a working tracker for it."
            onClick={() => setStep('describe')}
          />
          <OptionCard
            icon={<LayoutTemplate className="h-5 w-5" />}
            title="Choose a template"
            description="Start from a ready-made tracker shape and customize it."
            onClick={() => setStep('template')}
          />
          <OptionCard
            icon={<FilePlus2 className="h-5 w-5" />}
            title="Build from scratch"
            description="Start blank and add exactly the fields you want."
            onClick={() => applyGenerated(generateBlankModule())}
          />
        </div>
      )}

      {step === 'describe' && (
        <div className="space-y-4">
          <BackButton onClick={() => setStep('choose')} />
          <div>
            <h3 className="text-[15px] mb-2" style={{ fontFamily: 'var(--font-display)' }}>What would you like to track or manage?</h3>
            <Textarea
              autoFocus
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you want to achieve, learn, organize or track..."
            />
          </div>
          <Button onClick={runDescribe} disabled={!description.trim()} className="w-full justify-center">
            <Wand2 className="h-4 w-4" /> Generate module
          </Button>
        </div>
      )}

      {step === 'template' && (
        <div className="space-y-3">
          <BackButton onClick={() => setStep('choose')} />
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {templates.map((t) => {
              const Icon = resolveModuleIcon(t.icon)
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => applyGenerated(generateModuleFromTemplate(t.id))}
                  className="flex flex-col items-center gap-2 rounded-xl border p-3.5 text-center hover:bg-[var(--color-hover)] transition-colors"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  <div className="h-9 w-9 rounded-lg grid place-items-center" style={{ background: t.color + '33', color: t.color }}>
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <span className="text-[12.5px]">{t.label}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {step === 'preview' && draft && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <BackButton onClick={() => setStep('choose')} label="Start over" />
            {generated?.engine === 'template' && description.trim() && (
              <button type="button" onClick={runDescribe} className="inline-flex items-center gap-1.5 text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
                <RotateCcw className="h-3.5 w-3.5" /> Regenerate
              </button>
            )}
          </div>

          <ModuleConfigEditor
            draft={draft}
            onChange={setDraft}
            sectionId={sectionId}
            onSectionChange={setSectionId}
            sections={sections}
            generationNote={
              generated
                ? `Generated using the template engine (no AI provider is configured) — matched "${generated.matchedArchetype.replace(/-/g, ' ')}". Edit anything below before creating.`
                : undefined
            }
          />

          <div className="flex justify-end gap-2.5 pt-1 border-t" style={{ borderColor: 'var(--color-border)' }}>
            <Button type="button" variant="ghost" onClick={handleClose}>Cancel</Button>
            <Button type="button" disabled={submitting} onClick={handleCreate}>{submitting ? 'Creating…' : 'Create module'}</Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function OptionCard({ icon, title, description, onClick }: { icon: React.ReactNode; title: string; description: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-start gap-3 rounded-xl border p-4 text-left hover:bg-[var(--color-hover)] transition-colors"
      style={{ borderColor: 'var(--color-border)' }}
    >
      <div className="h-10 w-10 rounded-xl grid place-items-center shrink-0" style={{ background: 'var(--color-hover)', color: 'var(--color-primary)' }}>
        {icon}
      </div>
      <div>
        <p className="text-[14px] font-medium">{title}</p>
        <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--color-text-secondary)' }}>{description}</p>
      </div>
    </button>
  )
}

function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
      <ArrowLeft className="h-3.5 w-3.5" /> {label}
    </button>
  )
}
