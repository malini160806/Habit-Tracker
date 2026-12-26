import { createId } from '../utils/id'
import type { ModuleView } from '../db/types'
import { ARCHETYPES, GENERIC_ARCHETYPE, extractSignals, matchArchetype } from './archetypes'
import type { ModuleDefinitionDraft } from './schema'

export interface GeneratedModule {
  draft: ModuleDefinitionDraft
  sectionTitle: string
  /** How this draft was produced — surfaced in the preview UI per spec §7:
   *  "clearly indicate when template generation is used". No AI provider is
   *  configured in this project, so this is always 'template' today; the
   *  shape exists so a real AI provider can be dropped in later behind the
   *  same GeneratedModule contract without touching the UI. */
  engine: 'template'
  matchedArchetype: string
}

const STOPWORDS = new Set(['i', 'want', 'to', 'my', 'a', 'an', 'the', 'for', 'in', 'of', 'and', 'am', 'is', 'are', 'track', 'manage', 'organize'])

function titleCase(s: string): string {
  return s.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
}

/** Deliberately simple, deterministic name generation from a handful of common
 *  phrasings — not real NLP. Good enough to turn "I want to learn guitar in 90
 *  days" into "Guitar Learning" and fall back gracefully on anything else. */
function generateName(text: string, archetypeId: string, year: number | null): string {
  const trimmed = text.trim().replace(/\.+$/, '')

  let m = trimmed.match(/prepar(?:e|ing) for (?:my )?(.+)/i)
  if (m) return titleCase(m[1].trim()) + (year && !m[1].includes(String(year)) ? '' : '') + ' Preparation'

  m = trimmed.match(/learn(?:ing)? (?:to )?(.+?)(?:\s+in\s+\d.*)?$/i)
  if (m && archetypeId === 'skill-practice') return titleCase(m[1].split(' in ')[0].trim()) + ' Learning'

  m = trimmed.match(/manage (?:my )?(.+)/i)
  if (m) return titleCase(m[1].trim())

  m = trimmed.match(/track(?:ing)? (?:my )?(.+)/i)
  if (m) return titleCase(m[1].trim())

  // Fallback: strip stopwords, keep the first few meaningful words.
  const words = trimmed
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w && !STOPWORDS.has(w.toLowerCase()))
    .slice(0, 4)
  const base = words.length ? titleCase(words.join(' ')) : 'My Tracker'
  return base.toLowerCase().includes('tracker') ? base : `${base} Tracker`
}

function buildViews(): ModuleView[] {
  const tableId = createId()
  const cardId = createId()
  return [
    { id: tableId, name: 'Table', type: 'table' },
    { id: cardId, name: 'Cards', type: 'card' },
  ]
}

/** The core "describe what you want" generation engine (spec §4/§7). Runs
 *  entirely client-side via keyword matching + lightweight signal extraction
 *  — no network call, no AI provider required, nothing fabricated. Always
 *  produces a complete, editable draft; never an empty title card. */
export function generateModuleFromDescription(text: string): GeneratedModule {
  const signals = extractSignals(text)
  const archetype = matchArchetype(text)
  const fields = archetype.buildFields(signals).map((f, i) => ({ ...f, id: f.id || createId(), order: i }))
  const views = buildViews()
  const widgets = archetype.buildWidgets(signals).map((w) => ({ ...w, id: createId() }))

  const draft: ModuleDefinitionDraft = {
    name: generateName(text, archetype.id, signals.year).slice(0, 60),
    description: text.trim().slice(0, 240),
    icon: archetype.icon,
    color: archetype.color,
    fields,
    views,
    defaultViewId: views[0].id,
    dashboardWidgets: widgets,
    showOnDashboard: true,
  }

  return { draft, sectionTitle: archetype.sectionTitle, engine: 'template', matchedArchetype: archetype.id }
}

/** "Build from scratch" — the minimal valid starting point the field builder
 *  then lets the user add to. Still a real, usable module (one text field +
 *  a status), never a literally empty shell. */
export function generateBlankModule(name = 'New Module'): GeneratedModule {
  const views = buildViews()
  const titleId = createId()
  const statusId = createId()
  return {
    draft: {
      name,
      icon: 'sparkles',
      color: '#B9A0F5',
      fields: [
        { id: titleId, label: 'Title', type: 'short_text', order: 0, required: true, showInTable: true },
        { id: statusId, label: 'Status', type: 'status', order: 1, showInTable: true, options: [{ value: 'not_started', label: 'Not started' }, { value: 'in_progress', label: 'In progress' }, { value: 'done', label: 'Done' }] },
      ],
      views,
      defaultViewId: views[0].id,
      dashboardWidgets: [{ id: createId(), label: 'Entries', calculation: 'count' }],
      showOnDashboard: false,
    },
    sectionTitle: 'Personal',
    engine: 'template',
    matchedArchetype: 'blank',
  }
}

/** "Choose a template" — the same archetype library, picked explicitly rather
 *  than inferred, for users who'd rather browse than describe. */
export function listTemplates() {
  return [GENERIC_ARCHETYPE, ...ARCHETYPES].map((a) => ({ id: a.id, label: a.label, icon: a.icon, color: a.color }))
}

export function generateModuleFromTemplate(archetypeId: string, name?: string): GeneratedModule {
  const archetype = [...ARCHETYPES, GENERIC_ARCHETYPE].find((a) => a.id === archetypeId) ?? GENERIC_ARCHETYPE
  const signals = extractSignals('')
  const fields = archetype.buildFields(signals).map((f, i) => ({ ...f, order: i }))
  const views = buildViews()
  const widgets = archetype.buildWidgets(signals).map((w) => ({ ...w, id: createId() }))
  return {
    draft: {
      name: name?.trim() || archetype.label,
      icon: archetype.icon,
      color: archetype.color,
      fields,
      views,
      defaultViewId: views[0].id,
      dashboardWidgets: widgets,
      showOnDashboard: true,
    },
    sectionTitle: archetype.sectionTitle,
    engine: 'template',
    matchedArchetype: archetype.id,
  }
}
