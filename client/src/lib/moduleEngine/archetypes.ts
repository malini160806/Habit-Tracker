import type { ModuleField, ModuleWidgetConfig } from '../db/types'
import { DEFAULT_STATUS_OPTIONS } from './fieldTypes'

export interface ExtractedSignals {
  /** First "N days"-equivalent duration found (months/weeks converted to days). */
  durationDays: number | null
  /** First "N <noun>" target count found (e.g. "100 problems" -> 100). */
  targetCount: number | null
  targetCountNoun: string | null
  /** A bare 4-digit year mention (exam cohorts: "GATE 2027"). */
  year: number | null
}

const WORD_NUMBERS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12,
}

function wordToNumber(w: string): number | null {
  return WORD_NUMBERS[w.toLowerCase()] ?? null
}

export function extractSignals(text: string): ExtractedSignals {
  const lower = text.toLowerCase()
  let durationDays: number | null = null

  const dayMatch = lower.match(/(\d+)\s*days?/)
  const weekMatch = lower.match(/(\d+)\s*weeks?/)
  const monthMatch = lower.match(/(\d+)\s*months?/) ?? lower.match(/(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*months?/)
  if (dayMatch) durationDays = Number(dayMatch[1])
  else if (weekMatch) durationDays = Number(weekMatch[1]) * 7
  else if (monthMatch) {
    const n = /^\d+$/.test(monthMatch[1]) ? Number(monthMatch[1]) : wordToNumber(monthMatch[1])
    if (n) durationDays = n * 30
  }

  let targetCount: number | null = null
  let targetCountNoun: string | null = null
  const countMatch = lower.match(/(\d+)\s*(problems|questions|books|songs|classes|pages|chapters|sessions|workouts|clients|words|lessons)/)
  if (countMatch) {
    targetCount = Number(countMatch[1])
    targetCountNoun = countMatch[2]
  }

  const yearMatch = text.match(/\b(20\d{2})\b/)
  const year = yearMatch ? Number(yearMatch[1]) : null

  return { durationDays, targetCount, targetCountNoun, year }
}

export interface Archetype {
  id: string
  label: string
  keywords: string[]
  icon: string
  color: string
  sectionTitle: string
  buildFields: (signals: ExtractedSignals) => ModuleField[]
  buildWidgets: (signals: ExtractedSignals) => ModuleWidgetConfig[]
}

function field(partial: Omit<ModuleField, 'id' | 'order'> & { id: string; order: number }): ModuleField {
  return { showInTable: true, ...partial }
}

const STATUS_FIELD = (order: number): ModuleField =>
  field({ id: 'status', label: 'Status', type: 'status', order, options: DEFAULT_STATUS_OPTIONS, defaultValue: 'not_started' })

export const ARCHETYPES: Archetype[] = [
  {
    id: 'skill-practice',
    label: 'Skill practice',
    keywords: ['learn', 'practice', 'guitar', 'piano', 'violin', 'language', 'skill', 'python', 'coding', 'instrument', 'draw', 'drawing', 'cook', 'cooking'],
    icon: 'guitar',
    color: '#B9A0F5',
    sectionTitle: 'Personal Growth',
    buildFields: () => [
      field({ id: 'date', label: 'Practice date', type: 'date', order: 0, required: true }),
      field({ id: 'topic', label: 'Topic / song', type: 'short_text', order: 1, placeholder: 'What did you practice?' }),
      field({ id: 'category', label: 'Category', type: 'short_text', order: 2 }),
      field({ id: 'duration', label: 'Practice duration', type: 'duration', order: 3, unit: 'min' }),
      field({ id: 'difficulty', label: 'Difficulty', type: 'dropdown', order: 4, options: [{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }] }),
      STATUS_FIELD(5),
      field({ id: 'reference', label: 'Reference video / link', type: 'url', order: 6, showInTable: false }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 7, showInTable: false }),
    ],
    buildWidgets: (s) => [
      { id: 'w1', label: 'Practice sessions', calculation: 'count' },
      { id: 'w2', label: 'Total practice time (min)', calculation: 'sum', fieldId: 'duration' },
      { id: 'w3', label: 'Completion', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
      ...(s.durationDays ? [{ id: 'w4', label: `${s.durationDays}-day progress`, calculation: 'progress' as const, fieldId: 'date', target: s.durationDays }] : []),
    ],
  },
  {
    id: 'exam-prep',
    label: 'Exam preparation',
    keywords: ['exam', 'preparation', 'prepare', 'preparing', 'gate', 'ielts', 'toefl', 'upsc', 'civil service', 'gre', 'gmat', 'cat exam', 'neet', 'jee', 'test'],
    icon: 'graduation',
    color: '#91B8ED',
    sectionTitle: 'Career',
    buildFields: () => [
      field({ id: 'subject', label: 'Subject', type: 'short_text', order: 0, required: true }),
      field({ id: 'topic', label: 'Topic / chapter', type: 'short_text', order: 1 }),
      field({ id: 'priority', label: 'Priority', type: 'priority', order: 2, defaultValue: 'medium' }),
      STATUS_FIELD(3),
      field({ id: 'revisions', label: 'Revision count', type: 'number', order: 4, min: 0, showInTable: false }),
      field({ id: 'questions', label: 'Practice questions', type: 'number', order: 5, min: 0, showInTable: false }),
      field({ id: 'mock_score', label: 'Mock test score', type: 'percentage', order: 6, showInTable: false }),
      field({ id: 'study_duration', label: 'Study duration', type: 'duration', order: 7, unit: 'min', showInTable: false }),
      field({ id: 'exam_date', label: 'Exam date', type: 'date', order: 8 }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 9, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Topics covered', calculation: 'count' },
      { id: 'w2', label: 'Syllabus completion', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
      { id: 'w3', label: 'Total study time (min)', calculation: 'sum', fieldId: 'study_duration' },
      { id: 'w4', label: 'Average mock score', calculation: 'average', fieldId: 'mock_score' },
    ],
  },
  {
    id: 'finance',
    label: 'Finance & budgeting',
    keywords: ['expense', 'expenses', 'budget', 'finance', 'income', 'spending', 'savings', 'money'],
    icon: 'wallet',
    color: '#91CEAA',
    sectionTitle: 'Personal',
    buildFields: () => [
      field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
      field({ id: 'description', label: 'Description', type: 'short_text', order: 1, required: true }),
      field({ id: 'category', label: 'Category', type: 'dropdown', order: 2, options: [{ value: 'food', label: 'Food' }, { value: 'rent', label: 'Rent' }, { value: 'transport', label: 'Transport' }, { value: 'shopping', label: 'Shopping' }, { value: 'other', label: 'Other' }] }),
      field({ id: 'type', label: 'Type', type: 'dropdown', order: 3, options: [{ value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }] }),
      field({ id: 'amount', label: 'Amount', type: 'currency', order: 4, required: true }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 5, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Total amount', calculation: 'sum', fieldId: 'amount' },
      { id: 'w2', label: 'Entries', calculation: 'count' },
      { id: 'w3', label: 'Average transaction', calculation: 'average', fieldId: 'amount' },
    ],
  },
  {
    id: 'business-ops',
    label: 'Small business',
    keywords: ['business', 'clients', 'client', 'inventory', 'stock', 'orders', 'shop', 'store', 'clothing', 'boutique', 'products', 'sales'],
    icon: 'shopping',
    color: '#F2CB75',
    sectionTitle: 'Career',
    buildFields: () => [
      field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
      field({ id: 'name', label: 'Item / client', type: 'short_text', order: 1, required: true }),
      field({ id: 'category', label: 'Category', type: 'short_text', order: 2 }),
      field({ id: 'quantity', label: 'Quantity', type: 'number', order: 3, min: 0 }),
      field({ id: 'price', label: 'Price', type: 'currency', order: 4 }),
      STATUS_FIELD(5),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 6, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Total revenue', calculation: 'sum', fieldId: 'price' },
      { id: 'w2', label: 'Orders/items', calculation: 'count' },
      { id: 'w3', label: 'Completed', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
    ],
  },
  {
    id: 'fitness',
    label: 'Fitness & workouts',
    keywords: ['gym', 'workout', 'exercise', 'fitness', 'run', 'running', 'training', 'reps', 'sets', 'cardio'],
    icon: 'dumbbell',
    color: '#F5A0A0',
    sectionTitle: 'Health & Wellness',
    buildFields: () => [
      field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
      field({ id: 'workout_type', label: 'Workout type', type: 'dropdown', order: 1, options: [{ value: 'strength', label: 'Strength' }, { value: 'cardio', label: 'Cardio' }, { value: 'flexibility', label: 'Flexibility' }, { value: 'sports', label: 'Sports' }] }),
      field({ id: 'exercise', label: 'Exercise', type: 'short_text', order: 2 }),
      field({ id: 'sets', label: 'Sets', type: 'number', order: 3, min: 0, showInTable: false }),
      field({ id: 'reps', label: 'Reps', type: 'number', order: 4, min: 0, showInTable: false }),
      field({ id: 'duration', label: 'Duration', type: 'duration', order: 5, unit: 'min' }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 6, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Workouts logged', calculation: 'count' },
      { id: 'w2', label: 'Total time (min)', calculation: 'sum', fieldId: 'duration' },
    ],
  },
  {
    id: 'reading',
    label: 'Reading & learning',
    keywords: ['book', 'books', 'reading', 'read', 'novel'],
    icon: 'book',
    color: '#C9A0F5',
    sectionTitle: 'Personal Growth',
    buildFields: () => [
      field({ id: 'title', label: 'Title', type: 'short_text', order: 0, required: true }),
      field({ id: 'author', label: 'Author', type: 'short_text', order: 1 }),
      STATUS_FIELD(2),
      field({ id: 'pages', label: 'Pages', type: 'number', order: 3, min: 0, showInTable: false }),
      field({ id: 'rating', label: 'Rating', type: 'rating', order: 4 }),
      field({ id: 'started', label: 'Started', type: 'date', order: 5, showInTable: false }),
      field({ id: 'finished', label: 'Finished', type: 'date', order: 6, showInTable: false }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 7, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Books tracked', calculation: 'count' },
      { id: 'w2', label: 'Finished', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
      { id: 'w3', label: 'Average rating', calculation: 'average', fieldId: 'rating' },
    ],
  },
  {
    id: 'attendance',
    label: 'Attendance',
    keywords: ['attendance', 'college', 'class', 'classes', 'lecture', 'school', 'university'],
    icon: 'graduation',
    color: '#A0D8F5',
    sectionTitle: 'Personal Growth',
    buildFields: () => [
      field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
      field({ id: 'subject', label: 'Subject', type: 'short_text', order: 1 }),
      field({ id: 'status', label: 'Status', type: 'status', order: 2, options: [{ value: 'present', label: 'Present' }, { value: 'absent', label: 'Absent' }], defaultValue: 'present' }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 3, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Classes logged', calculation: 'count' },
      { id: 'w2', label: 'Attendance rate', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'present' },
    ],
  },
  {
    id: 'event-planning',
    label: 'Event planning',
    keywords: ['wedding', 'event', 'party', 'planning'],
    icon: 'heart',
    color: '#EBA8C4',
    sectionTitle: 'Personal',
    buildFields: () => [
      field({ id: 'task', label: 'Task', type: 'short_text', order: 0, required: true }),
      field({ id: 'category', label: 'Category', type: 'dropdown', order: 1, options: [{ value: 'venue', label: 'Venue' }, { value: 'catering', label: 'Catering' }, { value: 'guests', label: 'Guests' }, { value: 'decor', label: 'Decor' }, { value: 'budget', label: 'Budget' }, { value: 'other', label: 'Other' }] }),
      field({ id: 'due_date', label: 'Due date', type: 'date', order: 2 }),
      STATUS_FIELD(3),
      field({ id: 'assigned_to', label: 'Assigned to', type: 'short_text', order: 4, showInTable: false }),
      field({ id: 'budget', label: 'Budget', type: 'currency', order: 5 }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 6, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Tasks', calculation: 'count' },
      { id: 'w2', label: 'Completed', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
      { id: 'w3', label: 'Total budget', calculation: 'sum', fieldId: 'budget' },
    ],
  },
  {
    id: 'routine',
    label: 'Daily routine',
    keywords: ['routine', 'skincare', 'daily'],
    icon: 'leaf',
    color: '#A0F5D8',
    sectionTitle: 'Health & Wellness',
    buildFields: () => [
      field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
      field({ id: 'done', label: 'Completed', type: 'checkbox', order: 1 }),
      field({ id: 'result', label: 'How did it go?', type: 'dropdown', order: 2, options: [{ value: 'great', label: 'Great' }, { value: 'ok', label: 'Okay' }, { value: 'skipped', label: 'Skipped' }] }),
      field({ id: 'notes', label: 'Notes', type: 'long_text', order: 3, showInTable: false }),
    ],
    buildWidgets: () => [
      { id: 'w1', label: 'Days logged', calculation: 'count' },
      { id: 'w2', label: 'Completion rate', calculation: 'completion_rate', statusFieldId: 'result', doneValue: 'great' },
    ],
  },
]

export const GENERIC_ARCHETYPE: Archetype = {
  id: 'generic',
  label: 'General tracker',
  keywords: [],
  icon: 'sparkles',
  color: '#B9A0F5',
  sectionTitle: 'Personal',
  buildFields: () => [
    field({ id: 'date', label: 'Date', type: 'date', order: 0, required: true }),
    field({ id: 'title', label: 'Title', type: 'short_text', order: 1, required: true }),
    field({ id: 'category', label: 'Category', type: 'short_text', order: 2 }),
    STATUS_FIELD(3),
    field({ id: 'notes', label: 'Notes', type: 'long_text', order: 4, showInTable: false }),
  ],
  buildWidgets: () => [
    { id: 'w1', label: 'Entries', calculation: 'count' },
    { id: 'w2', label: 'Completed', calculation: 'completion_rate', statusFieldId: 'status', doneValue: 'done' },
  ],
}

export function matchArchetype(text: string): Archetype {
  const lower = text.toLowerCase()
  let best: { archetype: Archetype; score: number } | null = null
  for (const archetype of ARCHETYPES) {
    const score = archetype.keywords.reduce((s, kw) => (lower.includes(kw) ? s + 1 : s), 0)
    if (score > 0 && (!best || score > best.score)) best = { archetype, score }
  }
  return best?.archetype ?? GENERIC_ARCHETYPE
}
