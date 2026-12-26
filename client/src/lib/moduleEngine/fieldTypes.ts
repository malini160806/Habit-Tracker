import type { ModuleFieldType } from '../db/types'

export interface FieldTypeMeta {
  type: ModuleFieldType
  label: string
  description: string
  /** Whether this type needs an `options` list (dropdown/radio/etc). */
  needsOptions: boolean
  /** Whether min/max make sense for this type (number-ish). */
  supportsRange: boolean
  /** A sane default for `defaultValue` when a field of this type is first added. */
  emptyValue: string | number | boolean | string[] | null
}

/** The full allowlist of field types the field builder, dynamic form and
 *  dynamic table know how to render. This is the single source of truth —
 *  nothing outside this list can ever be chosen by a user or produced by the
 *  template generator, so a malformed/unexpected type string from untrusted
 *  input (a generated config, a synced payload from another device) is always
 *  rejected by schema.ts rather than silently rendered. */
export const FIELD_TYPE_META: Record<ModuleFieldType, FieldTypeMeta> = {
  short_text: { type: 'short_text', label: 'Short text', description: 'A single line of text', needsOptions: false, supportsRange: false, emptyValue: '' },
  long_text: { type: 'long_text', label: 'Long text', description: 'Multiple lines of text, notes', needsOptions: false, supportsRange: false, emptyValue: '' },
  number: { type: 'number', label: 'Number', description: 'A plain number', needsOptions: false, supportsRange: true, emptyValue: null },
  currency: { type: 'currency', label: 'Currency', description: 'A monetary amount', needsOptions: false, supportsRange: true, emptyValue: null },
  percentage: { type: 'percentage', label: 'Percentage', description: 'A value from 0 to 100', needsOptions: false, supportsRange: true, emptyValue: null },
  date: { type: 'date', label: 'Date', description: 'A calendar date', needsOptions: false, supportsRange: false, emptyValue: null },
  time: { type: 'time', label: 'Time', description: 'A time of day', needsOptions: false, supportsRange: false, emptyValue: null },
  datetime: { type: 'datetime', label: 'Date & time', description: 'Both date and time', needsOptions: false, supportsRange: false, emptyValue: null },
  dropdown: { type: 'dropdown', label: 'Dropdown', description: 'Pick one option', needsOptions: true, supportsRange: false, emptyValue: '' },
  multi_select: { type: 'multi_select', label: 'Multi-select', description: 'Pick multiple options', needsOptions: true, supportsRange: false, emptyValue: [] },
  checkbox: { type: 'checkbox', label: 'Checkbox', description: 'Yes / no toggle', needsOptions: false, supportsRange: false, emptyValue: false },
  radio: { type: 'radio', label: 'Radio buttons', description: 'Pick one option', needsOptions: true, supportsRange: false, emptyValue: '' },
  rating: { type: 'rating', label: 'Rating', description: 'A star rating (1–5)', needsOptions: false, supportsRange: false, emptyValue: null },
  progress: { type: 'progress', label: 'Progress bar', description: 'A 0–100% progress value', needsOptions: false, supportsRange: false, emptyValue: 0 },
  url: { type: 'url', label: 'Link', description: 'A web address', needsOptions: false, supportsRange: false, emptyValue: '' },
  email: { type: 'email', label: 'Email', description: 'An email address', needsOptions: false, supportsRange: false, emptyValue: '' },
  phone: { type: 'phone', label: 'Phone number', description: 'A phone number', needsOptions: false, supportsRange: false, emptyValue: '' },
  duration: { type: 'duration', label: 'Duration', description: 'A length of time in minutes', needsOptions: false, supportsRange: true, emptyValue: null },
  tags: { type: 'tags', label: 'Tags', description: 'Free-form labels', needsOptions: false, supportsRange: false, emptyValue: [] },
  status: { type: 'status', label: 'Status', description: 'A workflow status', needsOptions: true, supportsRange: false, emptyValue: '' },
  priority: { type: 'priority', label: 'Priority', description: 'Low / medium / high / urgent', needsOptions: true, supportsRange: false, emptyValue: '' },
  color: { type: 'color', label: 'Color', description: 'A color swatch', needsOptions: false, supportsRange: false, emptyValue: '#B9A0F5' },
}

export const FIELD_TYPE_LIST: FieldTypeMeta[] = Object.values(FIELD_TYPE_META)

export const DEFAULT_PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
]

export const DEFAULT_STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not started' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]
