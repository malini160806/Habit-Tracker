import { MODULE_ICON_MAP, MODULE_ICON_NAMES, MODULE_COLOR_PALETTE } from '@/lib/moduleEngine/icons'
import { Label } from '@/components/ui/Field'

export function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  return (
    <div>
      <Label>Icon</Label>
      <div className="grid grid-cols-8 gap-1.5">
        {MODULE_ICON_NAMES.map((name) => {
          const Icon = MODULE_ICON_MAP[name]
          const active = value === name
          return (
            <button
              key={name}
              type="button"
              onClick={() => onChange(name)}
              className="h-9 w-9 rounded-lg grid place-items-center transition-colors"
              style={{ background: active ? 'var(--color-primary)' : 'var(--color-hover)', color: active ? 'var(--color-bg)' : 'var(--color-text-secondary)' }}
              aria-label={name}
              aria-pressed={active}
            >
              <Icon className="h-4 w-4" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div>
      <Label>Color</Label>
      <div className="flex flex-wrap gap-2">
        {MODULE_COLOR_PALETTE.map((c) => (
          <label key={c} className="h-8 w-8 rounded-full cursor-pointer" style={{ background: c, outline: value === c ? '2px solid var(--color-text)' : 'none', outlineOffset: 2 }}>
            <input type="radio" value={c} checked={value === c} onChange={() => onChange(c)} className="sr-only" />
          </label>
        ))}
      </div>
    </div>
  )
}
