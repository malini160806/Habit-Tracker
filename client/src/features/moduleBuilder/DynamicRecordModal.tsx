import { useEffect, useState } from 'react'
import { Star } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Input, Textarea, Select, Label, ErrorText } from '@/components/ui/Field'
import { MODULE_COLOR_PALETTE } from '@/lib/moduleEngine/icons'
import { createModuleRecord, updateModuleRecord } from '@/lib/actions/moduleActions'
import { useCurrentUserId } from '@/lib/hooks/useCurrentUser'
import { useUiStore } from '@/lib/stores/uiStore'
import type { ModuleField, ModuleRecord } from '@/lib/db/types'

function FieldInput({ field, value, onChange }: { field: ModuleField; value: unknown; onChange: (v: unknown) => void }) {
  switch (field.type) {
    case 'long_text':
      return <Textarea rows={3} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
    case 'number':
    case 'currency':
    case 'percentage':
    case 'duration':
      return <Input type="number" min={field.min} max={field.max} value={(value as number) ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} placeholder={field.unit ? `in ${field.unit}` : field.placeholder} />
    case 'date':
      return <Input type="date" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
    case 'time':
      return <Input type="time" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
    case 'datetime':
      return <Input type="datetime-local" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
    case 'dropdown':
    case 'radio':
    case 'status':
    case 'priority':
      return (
        <Select value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">Choose…</option>
          {field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </Select>
      )
    case 'multi_select': {
      const selected = Array.isArray(value) ? (value as string[]) : []
      return (
        <div className="flex flex-wrap gap-1.5">
          {field.options?.map((o) => {
            const active = selected.includes(o.value)
            return (
              <button
                key={o.value}
                type="button"
                onClick={() => onChange(active ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
                className="rounded-full px-2.5 py-1 text-[12px]"
                style={{ background: active ? 'var(--color-primary)' : 'var(--color-hover)', color: active ? 'var(--color-bg)' : 'var(--color-text-secondary)' }}
              >
                {o.label}
              </button>
            )
          })}
        </div>
      )
    }
    case 'checkbox':
      return <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4" />
    case 'rating':
      return (
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} stars`}>
              <Star className="h-5 w-5" style={{ color: (value as number) >= n ? 'var(--color-secondary)' : 'var(--color-border)', fill: (value as number) >= n ? 'var(--color-secondary)' : 'none' }} />
            </button>
          ))}
        </div>
      )
    case 'progress':
      return (
        <div className="flex items-center gap-3">
          <input type="range" min={0} max={100} value={(value as number) ?? 0} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[var(--color-primary)]" />
          <span className="text-[12.5px] w-10 text-right" style={{ color: 'var(--color-text-secondary)' }}>{(value as number) ?? 0}%</span>
        </div>
      )
    case 'url':
      return <Input type="url" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="https://…" />
    case 'email':
      return <Input type="email" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} placeholder="name@example.com" />
    case 'phone':
      return <Input type="tel" value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
    case 'tags': {
      const tags = Array.isArray(value) ? (value as string[]) : []
      return (
        <Input
          value={tags.join(', ')}
          onChange={(e) => onChange(e.target.value.split(',').map((t) => t.trim()).filter(Boolean))}
          placeholder="comma, separated, tags"
        />
      )
    }
    case 'color':
      return (
        <div className="flex gap-2">
          {MODULE_COLOR_PALETTE.map((c) => (
            <label key={c} className="h-7 w-7 rounded-full cursor-pointer" style={{ background: c, outline: value === c ? '2px solid var(--color-text)' : 'none', outlineOffset: 2 }}>
              <input type="radio" value={c} checked={value === c} onChange={() => onChange(c)} className="sr-only" />
            </label>
          ))}
        </div>
      )
    default:
      return <Input value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />
  }
}

export function DynamicRecordModal({
  open, onClose, moduleId, fields, record,
}: {
  open: boolean
  onClose: () => void
  moduleId: string
  fields: ModuleField[]
  record?: ModuleRecord
}) {
  const userId = useCurrentUserId()
  const pushToast = useUiStore((s) => s.pushToast)
  const [values, setValues] = useState<Record<string, unknown>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (open) {
      const initial: Record<string, unknown> = {}
      for (const f of fields) initial[f.id] = record?.data[f.id] ?? f.defaultValue ?? null
      setValues(initial)
      setErrors({})
    }
  }, [open, record, fields])

  async function handleSubmit() {
    if (!userId) return
    setSubmitting(true)
    try {
      const result = record
        ? await updateModuleRecord(record.id, fields, values)
        : await createModuleRecord(userId, moduleId, fields, values)
      if (Object.keys(result.errors).length > 0) {
        setErrors(result.errors)
        return
      }
      pushToast({ message: record ? 'Record updated' : 'Record added', variant: 'success' })
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  const visibleFields = [...fields].sort((a, b) => a.order - b.order).filter((f) => !f.hidden)

  return (
    <Modal open={open} onClose={onClose} title={record ? 'Edit record' : 'Add record'} maxWidth="520px">
      <div className="space-y-3.5">
        {visibleFields.map((field) => (
          <div key={field.id}>
            <Label>{field.label}{field.required && ' *'}</Label>
            <FieldInput field={field} value={values[field.id]} onChange={(v) => setValues((s) => ({ ...s, [field.id]: v }))} />
            <ErrorText>{errors[field.id]}</ErrorText>
          </div>
        ))}
        <div className="flex justify-end gap-2.5 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="button" disabled={submitting} onClick={handleSubmit}>{submitting ? 'Saving…' : record ? 'Save changes' : 'Add record'}</Button>
        </div>
      </div>
    </Modal>
  )
}
