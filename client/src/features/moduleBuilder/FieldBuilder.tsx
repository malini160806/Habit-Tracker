import { useState } from 'react'
import { ChevronUp, ChevronDown, Trash2, Plus, X } from 'lucide-react'
import { Input, Select, Label } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { createId } from '@/lib/utils/id'
import { FIELD_TYPE_LIST, FIELD_TYPE_META } from '@/lib/moduleEngine/fieldTypes'
import type { ModuleField, ModuleFieldType } from '@/lib/db/types'

function emptyField(order: number): ModuleField {
  return { id: createId(), label: '', type: 'short_text', order, showInTable: true }
}

function OptionsEditor({ field, onChange }: { field: ModuleField; onChange: (f: ModuleField) => void }) {
  const [draft, setDraft] = useState('')
  const options = field.options ?? []

  function addOption() {
    const label = draft.trim()
    if (!label) return
    onChange({ ...field, options: [...options, { value: label.toLowerCase().replace(/\s+/g, '_'), label }] })
    setDraft('')
  }

  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5 mb-2">
        {options.map((opt, i) => (
          <span
            key={opt.value + i}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px]"
            style={{ background: 'var(--color-hover)' }}
          >
            {opt.label}
            <button type="button" onClick={() => onChange({ ...field, options: options.filter((_, idx) => idx !== i) })}>
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-1.5">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addOption() } }}
          placeholder="Add an option and press Enter"
          className="!py-1.5 !text-[12.5px]"
        />
        <Button type="button" size="sm" variant="secondary" onClick={addOption}>Add</Button>
      </div>
    </div>
  )
}

export function FieldBuilder({ fields, onChange }: { fields: ModuleField[]; onChange: (fields: ModuleField[]) => void }) {
  function update(id: string, patch: Partial<ModuleField>) {
    onChange(fields.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }

  function remove(id: string) {
    onChange(fields.filter((f) => f.id !== id).map((f, i) => ({ ...f, order: i })))
  }

  function move(id: string, dir: -1 | 1) {
    const idx = fields.findIndex((f) => f.id === id)
    const swapIdx = idx + dir
    if (idx < 0 || swapIdx < 0 || swapIdx >= fields.length) return
    const next = [...fields]
    ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
    onChange(next.map((f, i) => ({ ...f, order: i })))
  }

  function addField() {
    onChange([...fields, emptyField(fields.length)])
  }

  return (
    <div className="space-y-2.5">
      {fields.map((field, i) => {
        const meta = FIELD_TYPE_META[field.type]
        return (
          <div key={field.id} className="rounded-xl border p-3" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg-secondary)' }}>
            <div className="flex items-start gap-2">
              <div className="flex flex-col gap-0.5 pt-1.5 shrink-0">
                <button type="button" disabled={i === 0} onClick={() => move(field.id, -1)} className="disabled:opacity-25" aria-label="Move up">
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={i === fields.length - 1} onClick={() => move(field.id, 1)} className="disabled:opacity-25" aria-label="Move down">
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Input
                  value={field.label}
                  onChange={(e) => update(field.id, { label: e.target.value })}
                  placeholder="Field name"
                  className="!py-1.5 !text-[13px]"
                />
                <Select
                  value={field.type}
                  onChange={(e) => update(field.id, { type: e.target.value as ModuleFieldType, options: FIELD_TYPE_META[e.target.value as ModuleFieldType].needsOptions ? (field.options ?? []) : undefined })}
                  className="!py-1.5 !text-[13px]"
                >
                  {FIELD_TYPE_LIST.map((t) => <option key={t.type} value={t.type}>{t.label}</option>)}
                </Select>
              </div>

              <button type="button" onClick={() => remove(field.id)} className="shrink-0 p-1.5 rounded-lg hover:bg-[var(--color-hover)]" style={{ color: 'var(--color-danger)' }} aria-label="Delete field">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-2.5 ml-6 text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={!!field.required} onChange={(e) => update(field.id, { required: e.target.checked })} />
                Required
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={field.showInTable !== false} onChange={(e) => update(field.id, { showInTable: e.target.checked })} />
                Show in table
              </label>
              {meta.supportsRange && (
                <span className="flex items-center gap-1.5">
                  Unit:
                  <Input value={field.unit ?? ''} onChange={(e) => update(field.id, { unit: e.target.value })} placeholder="e.g. kg, min" className="!py-1 !px-2 !text-[12px] !w-24" />
                </span>
              )}
            </div>

            {meta.needsOptions && <div className="ml-6"><Label>Options</Label><OptionsEditor field={field} onChange={(f) => update(field.id, f)} /></div>}
          </div>
        )
      })}

      <Button type="button" variant="secondary" size="sm" onClick={addField} className="w-full justify-center">
        <Plus className="h-4 w-4" /> Add field
      </Button>
    </div>
  )
}
