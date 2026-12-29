// Core domain types shared across the app. Dates are stored as ISO strings
// (yyyy-MM-dd for day keys, full ISO for timestamps) so they sort naturally
// and survive structured-clone/IndexedDB round-trips.

export type ThemeName =
  | 'midnight-garden' | 'obsidian-gold' | 'forest-green' | 'warm-light'
  | 'ocean-calm' | 'sunset-energy' | 'soft-pastel' | 'mono-elegant' | 'lavender-dream' | 'rose-quartz'

export type HabitFrequency = 'daily' | 'weekly' | 'weekdays' | 'custom'

export type PlantType =
  | 'lavender' // reading
  | 'sunflower' // exercise
  | 'lotus' // meditation
  | 'bluebell' // water
  | 'cherry-blossom' // coding
  | 'moonflower' // sleep
  | 'rose' // journaling
  | 'fern' // generic / custom

export type GrowthStage =
  | 'seed'
  | 'sprout'
  | 'small-plant'
  | 'growing-plant'
  | 'bud'
  | 'blooming-flower'
  | 'mature-flower'

export interface Habit {
  id: string
  userId: string
  name: string
  description?: string
  category: string
  icon: string
  color: string
  plantType: PlantType
  frequency: HabitFrequency
  weekdays?: number[] // 0=Sunday..6=Saturday, used when frequency === 'weekdays' | 'custom'
  targetType: 'boolean' | 'numeric' | 'time'
  targetValue?: number
  targetUnit?: string
  polarity: 'positive' | 'negative'
  reminderTime?: string // HH:mm
  archived: boolean
  createdAt: string
  sortOrder: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface HabitCompletion {
  id: string
  userId: string
  habitId: string
  date: string // yyyy-MM-dd
  value: number // 1 for boolean habits, actual count for numeric/time
  completedAt: string // ISO timestamp
  xpAwarded: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface Task {
  id: string
  userId: string
  title: string
  notes?: string
  completed: boolean
  completedAt?: string
  priority: 'low' | 'medium' | 'high' | 'urgent'
  dueDate?: string
  scheduledDate?: string // for calendar/kanban "today/upcoming" grouping
  startTime?: string // HH:mm, for weekly planner time blocking
  endTime?: string
  tags: string[]
  category?: string
  recurrence?: 'none' | 'daily' | 'weekly' | 'monthly'
  parentTaskId?: string // subtasks
  status: 'inbox' | 'today' | 'upcoming' | 'done'
  linkedGoalId?: string
  priorityForDate?: string // set when this task is pinned as one of today's top-3 priorities
  createdAt: string
  sortOrder: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export type GoalCategory =
  | 'health'
  | 'career'
  | 'education'
  | 'money'
  | 'mind'
  | 'personal-growth'
  | 'relationships'
  | 'travel'
  | 'spirituality'
  | 'creativity'

export type GoalTimeframe = 'yearly' | 'quarterly' | 'monthly' | 'weekly' | 'daily'

export interface Milestone {
  id: string
  title: string
  done: boolean
  dueDate?: string
}

export interface Goal {
  id: string
  userId: string
  title: string
  description?: string
  category: GoalCategory
  timeframe: GoalTimeframe
  year: number
  targetValue: number
  currentValue: number
  unit: string
  startDate: string
  deadline: string
  priority: 'low' | 'medium' | 'high'
  milestones: Milestone[]
  linkedHabitIds: string[]
  notes?: string
  archived: boolean
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5

export interface JournalEntry {
  id: string
  userId: string
  date: string
  mood?: MoodLevel
  energy?: number // 0-10
  stress?: number // 0-10
  gratitude: string[]
  goodThings: string[]
  reflection?: string
  oneLineMemory?: string
  freeWriting?: string
  tags: string[]
  prompts: Record<string, string>
  createdAt: string
  updatedAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface WaterLog {
  id: string
  userId: string
  date: string
  amountMl: number
  loggedAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface SleepLog {
  id: string
  userId: string
  date: string
  bedtime?: string
  wakeTime?: string
  durationMinutes: number
  quality?: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface ExerciseLog {
  id: string
  userId: string
  date: string
  type: string
  durationMinutes: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface WellnessLog {
  id: string
  userId: string
  date: string
  screenTimeMinutes?: number
  weightKg?: number
  energyLevel?: number
  meditationMinutes?: number
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface Book {
  id: string
  userId: string
  title: string
  author: string
  coverColor: string
  coverUrl?: string
  totalPages: number
  pagesRead: number
  status: 'want-to-read' | 'reading' | 'completed' | 'paused'
  rating?: number
  notes?: string
  favoriteQuotes: string[]
  startedAt?: string
  completedAt?: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface FocusSession {
  id: string
  userId: string
  type: 'focus' | 'short-break' | 'long-break'
  durationMinutes: number
  startedAt: string // ISO timestamp — authoritative source for elapsed time
  endedAt?: string
  completed: boolean
  linkedTaskId?: string
  pausedAt?: string // set while paused; elapsed time freezes
  pausedAccumSeconds?: number // total seconds spent paused, subtracted from elapsed
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface DsaProblem {
  id: string
  userId: string
  name: string
  url?: string
  platform: string
  difficulty: 'easy' | 'medium' | 'hard'
  topic: string
  pattern?: string
  language: string
  attempts: number
  solved: boolean
  timeTakenMinutes?: number
  timeComplexity?: string
  spaceComplexity?: string
  notes?: string
  solution?: string
  lastRevisedAt?: string
  nextRevisionAt?: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export type PipelineStage =
  | 'applied'
  | 'online-assessment'
  | 'technical-interview'
  | 'hr-interview'
  | 'offer'
  | 'rejected'

export interface PlacementApplication {
  id: string
  userId: string
  company: string
  role: string
  appliedAt: string
  salaryPackage?: string
  jobDescription?: string
  jobUrl?: string
  referral: boolean
  stage: PipelineStage
  followUpDate?: string
  notes?: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface VocabWord {
  id: string
  userId: string
  word: string
  meaning: string
  synonyms: string[]
  antonyms: string[]
  example: string
  learnedAt: string
  lastReviewedAt?: string
  nextReviewAt?: string
  masteryLevel: number // 0-5, spaced-repetition box
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface FreelanceClient {
  id: string
  userId: string
  name: string
  company?: string
  email?: string
  notes?: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface FreelanceProject {
  id: string
  userId: string
  clientId: string
  title: string
  requirements?: string
  status: 'planning' | 'in-progress' | 'review' | 'completed' | 'cancelled'
  deadline?: string
  milestones: Milestone[]
  totalAmount: number
  amountPaid: number
  currency: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface TimeEntry {
  id: string
  userId: string
  projectId: string
  description?: string
  minutes: number
  date: string
}

export interface FinanceTransaction {
  id: string
  userId: string
  type: 'income' | 'expense' | 'savings'
  amount: number
  currency: string
  category: string
  note?: string
  date: string
  recurring: boolean
  recurrenceInterval?: 'weekly' | 'monthly' | 'yearly'
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface FinanceBudget {
  id: string
  userId: string
  category: string
  monthlyLimit: number
  currency: string
}

export interface VisionCard {
  id: string
  userId: string
  boardId: string
  type: 'image' | 'quote' | 'text'
  content: string // data URL for image, text for quote/text
  x: number
  y: number
  width: number
  height: number
  rotation: number
  color?: string
  linkedGoalId?: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface VisionBoard {
  id: string
  userId: string
  name: string
  background: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

/** 'proficient' is the legacy status value every pre-existing row may still carry
 *  (the module's original only status before 'paused'/'completed'/'mastered'
 *  existed) — still valid to read, treated as an alias for 'mastered' everywhere,
 *  never written by new code. */
export type LearningStatus = 'not-started' | 'in-progress' | 'paused' | 'completed' | 'mastered' | 'proficient'

export interface LearningResource {
  id: string
  label: string
  url: string
}

export interface LearningMilestone {
  id: string
  title: string
  done: boolean
}

/**
 * A user-created learning topic — anything from "Guitar" to "Java" to "Public
 * speaking". `topic` is kept as the display name for backward compatibility with
 * every pre-existing row (the module originally only had topic/status/progressPct/
 * notes); every field below is additive and optional so old rows keep rendering
 * correctly without a migration. `status: 'proficient'` is a legacy value from
 * before 'completed'/'mastered' existed — still accepted on read, never written by
 * new code (see learningActions.ts).
 */
export interface LearningTrack {
  id: string
  userId: string
  topic: string
  status: LearningStatus
  progressPct: number
  notes?: string
  description?: string
  icon?: string
  color?: string
  category?: string
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
  startDate?: string
  targetDate?: string
  targetFrequency?: 'daily' | 'weekly'
  targetAmount?: string // free-form, e.g. "30 minutes" or "2 chapters"
  resources?: LearningResource[]
  milestones?: LearningMilestone[]
  autoProgressFromMilestones?: boolean
  loggedMinutes?: number
  archived?: boolean
  pinned?: boolean
  sortOrder?: number
  createdAt?: string
  updatedAt?: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface ProjectTask {
  id: string
  title: string
  done: boolean
}

export interface Project {
  id: string
  userId: string
  title: string
  description?: string
  color: string
  status: 'planning' | 'in-progress' | 'review' | 'done'
  linkedGoalId?: string
  tasks: ProjectTask[]
  deadline?: string
  createdAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface Note {
  id: string
  userId: string
  title: string
  content: string
  tags: string[]
  pinned: boolean
  createdAt: string
  updatedAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

/** A personal note attached to a specific calendar day — surfaced in the Calendar
 *  module's date cells and right-side panel. Distinct from `Note` (the standalone
 *  Notes page): every CalendarNote is day-scoped and multiple can share a date. */
export interface CalendarNote {
  id: string
  userId: string
  date: string // yyyy-MM-dd — the day this note belongs to
  title: string
  description?: string
  time?: string // HH:mm, optional
  color: string
  reminder?: string // HH:mm, optional — mirrors Habit.reminderTime (stored, not push-notified)
  pinned: boolean
  /** "day" (default, absent = "day") = tied to `date` exactly, shown in that day's
   *  cell/column. "week" = a My Week "Weekly Notes" entry — `date` holds that
   *  week's Monday so it still range-queries correctly, but it is never shown in
   *  a specific day's cell (Calendar and My Week's day columns both filter it out). */
  scope?: 'day' | 'week'
  createdAt: string
  updatedAt: string
  // --- Phase 8 sync metadata (optional: absent on rows never synced) ---
  version?: number
  deletedAt?: string
}

export interface XpTransaction {
  id: string
  userId: string
  amount: number
  reason: string
  sourceType: string
  sourceId: string // used for de-duplication, e.g. `habit:${habitId}:${date}`
  createdAt: string
}

export interface Achievement {
  id: string
  userId: string
  key: string
  title: string
  description: string
  icon: string
  unlockedAt: string
}

export interface UserProfile {
  id: string
  name: string
  avatarColor: string
  createdAt: string
  isGuest: boolean
  onboardingComplete: boolean
  xp: number
  level: number
  wakeTime?: string
  sleepTime?: string
  waterTargetMl: number
  bookTargetPerYear: number
  skillsToLearn: string[]
  careerGoalsText?: string
  financeGoalsText?: string
  topGoals: string[]
  habitsToBuild: string[]
  habitsToQuit: string[]
  yearVision?: string
}

// ---------------------------------------------------------------------------
// Workspace Builder — user-defined modules, fields and sections. See
// client/src/lib/moduleEngine for the field-type allowlist, validation and the
// natural-language/template generation engine that produces these shapes, and
// client/src/lib/actions/moduleActions.ts for the only code allowed to write
// them (mirrors the create/update/delete pattern every other action file uses).
// ---------------------------------------------------------------------------

/** Allowlisted field types the dynamic record form/table know how to render.
 *  Keep in lockstep with FIELD_TYPE_META in lib/moduleEngine/fieldTypes.ts —
 *  that file is the single source of truth for labels/icons/defaults; this
 *  union is just the stored-shape contract. Adding a type means adding both. */
export type ModuleFieldType =
  | 'short_text' | 'long_text' | 'number' | 'currency' | 'percentage'
  | 'date' | 'time' | 'datetime'
  | 'dropdown' | 'multi_select' | 'checkbox' | 'radio'
  | 'rating' | 'progress' | 'url' | 'email' | 'phone' | 'duration'
  | 'tags' | 'status' | 'priority' | 'color'

export interface ModuleFieldOption {
  value: string
  label: string
  color?: string
}

export interface ModuleField {
  /** Stable id — generated once, never reused for a different field. Renaming
   *  `label` never touches this, so existing record values survive renames. */
  id: string
  label: string
  type: ModuleFieldType
  required?: boolean
  placeholder?: string
  defaultValue?: string | number | boolean | string[] | null
  min?: number
  max?: number
  unit?: string
  /** For dropdown / multi_select / radio / status / priority. */
  options?: ModuleFieldOption[]
  showInTable?: boolean
  hidden?: boolean
  order: number
}

/** Kanban/Calendar/Timeline are designed-for but not yet implemented renderers
 *  — see MODULE_BUILDER_PROGRESS.md. Only list types the renderer actually has. */
export type ModuleViewType = 'table' | 'card' | 'list'

export interface ModuleView {
  id: string
  name: string
  type: ModuleViewType
  groupByFieldId?: string
  sortByFieldId?: string
  visibleFieldIds?: string[]
}

export type ModuleWidgetCalculation = 'count' | 'sum' | 'average' | 'completion_rate' | 'progress'

export interface ModuleWidgetConfig {
  id: string
  label: string
  calculation: ModuleWidgetCalculation
  /** Field the calculation reads (sum/average/progress); omitted for `count`. */
  fieldId?: string
  /** Field + value that counts as "done" for `completion_rate`. */
  statusFieldId?: string
  doneValue?: string
  /** Target used by `progress` (e.g. "100 problems", "90 days"). */
  target?: number
}

export type ModuleSource = 'manual' | 'template' | 'ai'

export interface ModuleDefinition {
  id: string
  userId: string
  /** null = unsectioned, rendered under a fallback "My Modules" group. */
  sectionId: string | null
  name: string
  description?: string
  /** lucide-react icon name — looked up through the small allowlist map in
   *  lib/moduleEngine/icons.ts, never a dynamic `import *` (see project memory
   *  on why that blew up a chunk size before). */
  icon: string
  color: string
  fields: ModuleField[]
  views: ModuleView[]
  defaultViewId: string
  dashboardWidgets: ModuleWidgetConfig[]
  showOnDashboard: boolean
  source: ModuleSource
  pinned: boolean
  order: number
  hiddenAt?: string | null
  archivedAt?: string | null
  deletedAt?: string | null
  createdAt: string
  updatedAt: string
  version?: number
}

export interface ModuleRecord {
  id: string
  userId: string
  moduleId: string
  /** Keyed by ModuleField.id. Untyped at rest (JSONB-equivalent) — the field
   *  config is what gives it meaning; validated against that config on write
   *  by moduleActions, never trusted blindly on read. */
  data: Record<string, unknown>
  createdAt: string
  updatedAt: string
  deletedAt?: string | null
  version?: number
}

export interface WorkspaceSection {
  id: string
  userId: string
  title: string
  icon?: string
  color?: string
  order: number
  collapsed?: boolean
  hiddenAt?: string | null
  deletedAt?: string | null
  createdAt: string
  version?: number
}

export interface AppSettings {
  id: string // singleton row keyed by userId
  userId: string
  theme: ThemeName
  timezone: string
  dateFormat: string
  currency: string
  startOfWeek: 0 | 1
  reducedMotion: boolean
  animationIntensity: 'low' | 'medium' | 'high'
  soundEnabled: boolean
  dashboardWidgetOrder: string[]
  hiddenWidgets: string[]
  widgetSizes: Record<string, 'normal' | 'wide'>
  widgetColors: Record<string, string>
  aiConsent: boolean
  // --- Sidebar / mobile nav customization ("Customize Workspace" in Settings) ---
  /** Nav item `to` paths (e.g. "/dsa") the user has hidden from their sidebar and
   *  mobile nav. Hiding a module only affects navigation — its data is untouched. */
  navHiddenItems?: string[]
  /** Full flattened display order of nav item `to` paths across all groups. Items
   *  not listed here keep navConfig's built-in order, appended after the ones that
   *  are (same reconciliation pattern as dashboard widgets — see
   *  resolveWidgetOrder/resolveNavGroups). */
  navOrder?: string[]
  /** Nav item `to` paths pinned for quick access — drives the mobile bottom tab bar
   *  once the user has pinned at least one item. */
  navPinned?: string[]
  /** Nav item `to` path -> user-chosen display label override. */
  navCustomLabels?: Record<string, string>
}

// ---------------------------------------------------------------------------
// Phase 8 — cloud sync engine local storage
// ---------------------------------------------------------------------------

export type SyncEntityType =
  | 'habit'
  | 'habitCompletion'
  | 'task'
  | 'goal'
  | 'project'
  | 'journalEntry'
  | 'note'
  | 'calendarNote'
  | 'book'
  | 'vocabWord'
  | 'waterLog'
  | 'sleepLog'
  | 'exerciseLog'
  | 'wellnessLog'
  | 'focusSession'
  | 'dsaProblem'
  | 'placementApplication'
  | 'freelanceClient'
  | 'freelanceProject'
  | 'financeTransaction'
  | 'achievement'
  | 'visionBoard'
  | 'visionCard'
  | 'learningTrack'
  | 'moduleDefinition'
  | 'moduleRecord'
  | 'workspaceSection'
export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE' | 'UPSERT'
export type SyncQueueStatus = 'PENDING' | 'PROCESSING' | 'FAILED' | 'CONFLICT'

export interface SyncQueueItem {
  mutationId: string // primary key — also the idempotency key sent to the server
  userId: string
  deviceId: string
  entityType: SyncEntityType
  entityId: string
  operation: SyncOperation
  payload: Record<string, unknown>
  baseVersion?: number
  status: SyncQueueStatus
  retryCount: number
  nextRetryAt?: string // ISO — do not attempt again before this time
  createdAt: string
  updatedAt: string
  lastError?: string
  dependencyId?: string // another mutationId that must be applied first (same-batch ordering)
  leaseExpiresAt?: string // set while a sync cycle is actively uploading this item
}

export interface SyncMetadataRow {
  userId: string // primary key — one row per account on this device
  deviceId: string
  lastCursor: number
  lastSuccessfulSyncAt?: string
  lastAttemptAt?: string
  bootstrapCompleted: boolean
  bootstrapCursorHint?: number // in-progress bootstrap's pinned snapshot cursor, if resuming
  bootstrapRemainingTypes?: string[] // entity types not yet fully paginated, if resuming
  schemaVersion: number
  leaseOwner?: string // a random id identifying which tab currently holds the sync lock
  leaseExpiresAt?: string
}

export interface SyncConflictRow {
  conflictId: string
  userId: string
  entityType: SyncEntityType
  entityId: string
  localVersion?: number
  serverVersion: number
  localData: Record<string, unknown>
  serverData: Record<string, unknown>
  createdAt: string
  resolutionStatus: 'PENDING' | 'KEPT_LOCAL' | 'KEPT_SERVER'
}
