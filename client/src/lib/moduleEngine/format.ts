import { format, parseISO } from 'date-fns'
import type { ModuleField } from '../db/types'

function safeFormat(value: string, pattern: string): string {
  try {
    return format(parseISO(value), pattern)
  } catch {
    return value
  }
}

/** Renders any field's stored value as plain display text — used by the
 *  dynamic table view and anywhere else a record needs a quick textual
 *  summary (search, card subtitles). Rich renders (stars, progress bars,
 *  colored chips) are handled separately in the table/card components
 *  themselves; this is the plain-text fallback and the one used for search. */
export function formatFieldValue(field: ModuleField, value: unknown): string {
  if (value === null || value === undefined || value === '') return '—'
  switch (field.type) {
    case 'date': return safeFormat(String(value), 'd MMM yyyy')
    case 'datetime': return safeFormat(String(value), 'd MMM yyyy, h:mm a')
    case 'currency': return `${Number(value).toLocaleString()}${field.unit ? ` ${field.unit}` : ''}`
    case 'percentage': return `${value}%`
    case 'duration': return `${value}${field.unit ?? ' min'}`
    case 'checkbox': return value ? 'Yes' : 'No'
    case 'rating': return '★'.repeat(Number(value))
    case 'progress': return `${value}%`
    case 'multi_select':
    case 'tags': return Array.isArray(value) ? value.join(', ') : String(value)
    case 'dropdown':
    case 'radio':
    case 'status':
    case 'priority': {
      const opt = field.options?.find((o) => o.value === value)
      return opt?.label ?? String(value)
    }
    default: return String(value)
  }
}
