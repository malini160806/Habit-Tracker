import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Card } from '@/components/ui/Card'
import { db } from '@/lib/db/db'
import { resolveModuleIcon } from '@/lib/moduleEngine/icons'
import type { ModuleDefinition, ModuleRecord, ModuleWidgetConfig } from '@/lib/db/types'

function computeWidgetValue(widget: ModuleWidgetConfig, records: ModuleRecord[]): string {
  switch (widget.calculation) {
    case 'count':
      return String(records.length)
    case 'sum': {
      if (!widget.fieldId) return '0'
      const sum = records.reduce((s, r) => s + (Number(r.data[widget.fieldId!]) || 0), 0)
      return sum.toLocaleString()
    }
    case 'average': {
      if (!widget.fieldId || records.length === 0) return '—'
      const sum = records.reduce((s, r) => s + (Number(r.data[widget.fieldId!]) || 0), 0)
      return (sum / records.length).toFixed(1)
    }
    case 'completion_rate': {
      if (!widget.statusFieldId || records.length === 0) return '0%'
      const done = records.filter((r) => r.data[widget.statusFieldId!] === widget.doneValue).length
      return `${Math.round((done / records.length) * 100)}%`
    }
    case 'progress': {
      if (!widget.target) return '—'
      const pct = Math.min(100, Math.round((records.length / widget.target) * 100))
      return `${pct}%`
    }
    default:
      return '—'
  }
}

/** The generic, config-driven dashboard widget every custom module gets for
 *  free when "show on dashboard" is on (spec §14) — reads the module's own
 *  `dashboardWidgets` config and its real records, never fabricated numbers. */
export function ModuleSummaryWidget({ module }: { module: ModuleDefinition }) {
  const navigate = useNavigate()
  const Icon = resolveModuleIcon(module.icon)
  const records = useLiveQuery(async () => {
    const rows = await db.moduleRecords.where('moduleId').equals(module.id).toArray()
    return rows.filter((r) => !r.deletedAt)
  }, [module.id]) ?? []

  const widgets = module.dashboardWidgets.slice(0, 3)

  return (
    <Card className="cursor-pointer hover:opacity-90 h-full flex flex-col" onClick={() => navigate(`/m/${module.id}`)}>
      <div className="flex items-center gap-2 mb-3">
        <div className="h-7 w-7 rounded-lg grid place-items-center shrink-0" style={{ background: module.color + '33', color: module.color }}>
          <Icon className="h-3.5 w-3.5" />
        </div>
        <p className="text-[13px] font-medium truncate">{module.name}</p>
      </div>
      {widgets.length === 0 ? (
        <p className="text-[12px]" style={{ color: 'var(--color-text-secondary)' }}>{records.length} records</p>
      ) : (
        <div className="flex-1 grid grid-cols-2 gap-2.5">
          {widgets.map((w) => (
            <div key={w.id}>
              <p className="text-[17px] font-[var(--font-mono)]">{computeWidgetValue(w, records)}</p>
              <p className="text-[10.5px] truncate" style={{ color: 'var(--color-text-secondary)' }}>{w.label}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}
