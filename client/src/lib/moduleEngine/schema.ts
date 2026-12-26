import { z } from 'zod'
import { FIELD_TYPE_META } from './fieldTypes'
import { MODULE_ICON_NAMES } from './icons'
import type { ModuleFieldType } from '../db/types'

/** Validates any ModuleDefinition/ModuleField shape before it is written to
 *  Dexie or rendered — whether it came from the user's own form, the template
 *  generator, a future AI provider, or a synced payload from another device.
 *  Treat ALL of those as untrusted: a malformed field `type` must fail here,
 *  not reach the dynamic form/table renderer (which switches on `type` and
 *  would otherwise render nothing or throw deep in a component tree). */

const FIELD_TYPES = Object.keys(FIELD_TYPE_META) as [ModuleFieldType, ...ModuleFieldType[]]

export const moduleFieldOptionSchema = z.object({
  value: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  color: z.string().max(20).optional(),
})

export const moduleFieldSchema = z.object({
  id: z.string().min(1).max(100),
  label: z.string().trim().min(1, 'Field needs a name').max(60),
  type: z.enum(FIELD_TYPES),
  required: z.boolean().optional(),
  placeholder: z.string().max(120).optional(),
  defaultValue: z.union([z.string(), z.number(), z.boolean(), z.array(z.string()), z.null()]).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  unit: z.string().max(20).optional(),
  options: z.array(moduleFieldOptionSchema).max(50).optional(),
  showInTable: z.boolean().optional(),
  hidden: z.boolean().optional(),
  order: z.number(),
})

export const moduleViewSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(60),
  type: z.enum(['table', 'card', 'list']),
  groupByFieldId: z.string().optional(),
  sortByFieldId: z.string().optional(),
  visibleFieldIds: z.array(z.string()).optional(),
})

export const moduleWidgetConfigSchema = z.object({
  id: z.string().min(1).max(100),
  label: z.string().trim().min(1).max(80),
  calculation: z.enum(['count', 'sum', 'average', 'completion_rate', 'progress']),
  fieldId: z.string().optional(),
  statusFieldId: z.string().optional(),
  doneValue: z.string().optional(),
  target: z.number().optional(),
})

export const moduleDefinitionDraftSchema = z.object({
  name: z.string().trim().min(1, 'Module needs a name').max(60),
  description: z.string().max(240).optional(),
  icon: z.enum(MODULE_ICON_NAMES as [string, ...string[]]).catch('sparkles'),
  color: z.string().max(20),
  fields: z.array(moduleFieldSchema).min(1, 'Add at least one field').max(40),
  views: z.array(moduleViewSchema).min(1).max(10),
  defaultViewId: z.string(),
  dashboardWidgets: z.array(moduleWidgetConfigSchema).max(10),
  showOnDashboard: z.boolean(),
})

export type ModuleDefinitionDraft = z.infer<typeof moduleDefinitionDraftSchema>

/** Record values are validated field-by-field against the module's own field
 *  config rather than a single static schema, since every module's shape is
 *  user-defined. Returns a cleaned, type-coerced data object plus any errors
 *  (keyed by field id) for the form to surface. */
export function validateRecordData(
  fields: { id: string; label: string; type: string; required?: boolean }[],
  data: Record<string, unknown>,
): { data: Record<string, unknown>; errors: Record<string, string> } {
  const cleaned: Record<string, unknown> = {}
  const errors: Record<string, string> = {}

  for (const field of fields) {
    const raw = data[field.id]
    const isEmpty = raw === undefined || raw === null || raw === ''

    if (field.required && isEmpty && field.type !== 'checkbox') {
      errors[field.id] = `${field.label} is required`
      continue
    }
    if (isEmpty) {
      cleaned[field.id] = null
      continue
    }

    switch (field.type) {
      case 'number':
      case 'currency':
      case 'percentage':
      case 'duration':
      case 'progress':
      case 'rating': {
        const n = typeof raw === 'number' ? raw : Number(raw)
        if (Number.isNaN(n)) { errors[field.id] = `${field.label} must be a number`; break }
        cleaned[field.id] = n
        break
      }
      case 'checkbox':
        cleaned[field.id] = Boolean(raw)
        break
      case 'multi_select':
      case 'tags':
        cleaned[field.id] = Array.isArray(raw) ? raw.map(String) : [String(raw)]
        break
      default:
        cleaned[field.id] = typeof raw === 'string' ? raw.slice(0, 5000) : raw
    }
  }

  return { data: cleaned, errors }
}
