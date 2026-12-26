import { X, Sparkles } from 'lucide-react'
import { Input, Textarea, Label, Select } from '@/components/ui/Field'
import { IconPicker, ColorPicker } from './IconColorPicker'
import { FieldBuilder } from './FieldBuilder'
import type { ModuleDefinitionDraft } from '@/lib/moduleEngine/schema'
import type { WorkspaceSection } from '@/lib/db/types'

interface Props {
  draft: ModuleDefinitionDraft
  onChange: (draft: ModuleDefinitionDraft) => void
  sectionId: string | null
  onSectionChange: (id: string | null) => void
  sections: WorkspaceSection[]
  generationNote?: string
}

/** The shared "what does this module look like" form used both by the
 *  Create Module preview step and by Edit Module later — one definition of
 *  "editable module config" per spec §4 ("the user must be able to modify
 *  everything before confirming creation"). */
export function ModuleConfigEditor({ draft, onChange, sectionId, onSectionChange, sections, generationNote }: Props) {
  return (
    <div className="space-y-5">
      {generationNote && (
        <div className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px]" style={{ borderColor: 'var(--color-border)', background: 'var(--color-hover)', color: 'var(--color-text-secondary)' }}>
          <Sparkles className="h-4 w-4 shrink-0 mt-0.5" style={{ color: 'var(--color-primary)' }} />
          {generationNote}
        </div>
      )}

      <div>
        <Label>Module name</Label>
        <Input value={draft.name} onChange={(e) => onChange({ ...draft, name: e.target.value })} placeholder="e.g. Guitar Learning" />
      </div>

      <div>
        <Label>Description (optional)</Label>
        <Textarea rows={2} value={draft.description ?? ''} onChange={(e) => onChange({ ...draft, description: e.target.value })} placeholder="What is this module for?" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <IconPicker value={draft.icon} onChange={(icon) => onChange({ ...draft, icon })} />
        <ColorPicker value={draft.color} onChange={(color) => onChange({ ...draft, color })} />
      </div>

      <div>
        <Label>Sidebar section</Label>
        <Select value={sectionId ?? ''} onChange={(e) => onSectionChange(e.target.value || null)}>
          <option value="">My Modules (unsectioned)</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </Select>
      </div>

      <div>
        <Label>Fields</Label>
        <FieldBuilder fields={draft.fields} onChange={(fields) => onChange({ ...draft, fields })} />
      </div>

      <div>
        <Label>Dashboard widgets</Label>
        <div className="space-y-1.5">
          {draft.dashboardWidgets.length === 0 && (
            <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>No widgets suggested — you can still add this module to your dashboard as a simple entry count.</p>
          )}
          {draft.dashboardWidgets.map((w) => (
            <div key={w.id} className="flex items-center justify-between rounded-lg px-3 py-2 text-[12.5px]" style={{ background: 'var(--color-hover)' }}>
              <span>{w.label}</span>
              <button
                type="button"
                onClick={() => onChange({ ...draft, dashboardWidgets: draft.dashboardWidgets.filter((x) => x.id !== w.id) })}
                aria-label={`Remove ${w.label} widget`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <label className="flex items-center gap-1.5 mt-2.5 text-[12.5px]" style={{ color: 'var(--color-text-secondary)' }}>
          <input type="checkbox" checked={draft.showOnDashboard} onChange={(e) => onChange({ ...draft, showOnDashboard: e.target.checked })} />
          Show this module's summary on my Today dashboard
        </label>
      </div>
    </div>
  )
}
