import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Input } from './Field'

export function TagListEditor({
  values,
  onChange,
  placeholder = 'Add item',
  max,
}: {
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
  max?: number
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const v = draft.trim()
    if (!v || (max && values.length >= max)) return
    onChange([...values, v])
    setDraft('')
  }

  return (
    <div>
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
          placeholder={placeholder}
        />
        <button
          type="button"
          onClick={add}
          className="rounded-lg px-3 grid place-items-center shrink-0"
          style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)' }}
          aria-label="Add"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {values.map((v, i) => (
            <span
              key={`${v}-${i}`}
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px]"
              style={{ background: 'var(--color-hover)', border: '1px solid var(--color-border)' }}
            >
              {v}
              <button type="button" onClick={() => onChange(values.filter((_, idx) => idx !== i))} aria-label={`Remove ${v}`}>
                <X className="h-3 w-3" style={{ color: 'var(--color-text-secondary)' }} />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
