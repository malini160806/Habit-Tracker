import { db } from './db'
import { createId } from '../utils/id'
import { todayKey, daysAgoKey } from '../utils/dates'
import { DEFAULT_HABITS } from './seed'
import { levelForXp } from '../xp'
import type {
  Achievement,
  AppSettings,
  FinanceTransaction,
  Goal,
  HabitCompletion,
  JournalEntry,
  Note,
  Project,
  Task,
  UserProfile,
  WaterLog,
  XpTransaction,
} from './types'

/**
 * Seeds a temporary, fully isolated "Try Demo" profile with realistic fictional
 * records so a first-time visitor sees an active, lived-in workspace rather than an
 * empty one — without ever touching the production API or a real account.
 *
 * Deliberately namespaced `demo-*` (never `guest-*`) so it can never collide with, or
 * be mistaken for, a real legacy guest profile that might already live in this
 * browser's IndexedDB (see sessionStore's `isDemo` flag and SYNC_ARCHITECTURE's guest
 * migration rules) — `clearDemoUser` only ever deletes rows carrying this exact id.
 *
 * Covers the modules a visitor is most likely to open from the landing page tour
 * (habits, tasks, goals, projects, water, journal, notes, finance, XP/achievements).
 * It intentionally does not seed every one of the app's ~29 modules — see
 * PROGRESS.md / this function's call site for the up-to-date list of what a demo
 * session shows vs. leaves empty.
 */
export async function createDemoUser(): Promise<string> {
  const userId = `demo-${createId()}`
  const now = new Date()
  const nowIso = now.toISOString()

  const profile: UserProfile = {
    id: userId,
    name: 'Alex',
    avatarColor: '#8FD0A6',
    createdAt: daysAgoKey(42) + 'T08:00:00.000Z',
    isGuest: true,
    onboardingComplete: true,
    xp: 0, // filled in below, after the XP ledger is built, so the two can't drift apart
    level: 1,
    waterTargetMl: 2000,
    bookTargetPerYear: 12,
    skillsToLearn: ['System design', 'Spanish'],
    topGoals: ['Ship the v2 launch', 'Run a 10k', 'Read 12 books'],
    habitsToBuild: ['Wake up early', 'Meditation'],
    habitsToQuit: ['Reduce screen time'],
  }
  await db.userProfiles.add(profile)

  const settings: AppSettings = {
    id: `settings-${userId}`,
    userId,
    theme: 'midnight-garden',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd MMM yyyy',
    currency: 'INR',
    startOfWeek: 1,
    reducedMotion: false,
    animationIntensity: 'high',
    soundEnabled: true,
    dashboardWidgetOrder: [
      'priorities', 'habits', 'garden', 'water', 'focus', 'mood', 'journal',
      'goals', 'streaks', 'stats', 'reading', 'sleep',
    ],
    hiddenWidgets: [],
    widgetSizes: {},
    widgetColors: {},
    aiConsent: false,
  }
  await db.appSettings.add(settings)

  // --- Habits: the first 8 defaults, each with 30 days of history at a realistic
  // (not perfect) completion rate, so the heatmap/streak/garden all have real shape.
  const habitDefs = DEFAULT_HABITS.slice(0, 8)
  const habits = habitDefs.map((def) => ({
    ...def,
    id: createId(),
    userId,
    frequency: 'daily' as const,
    archived: false,
    createdAt: daysAgoKey(42) + 'T08:00:00.000Z',
    sortOrder: habitDefs.indexOf(def),
  }))
  await db.habits.bulkAdd(habits)

  const completions: HabitCompletion[] = []
  let xpFromHabits = 0
  for (let dayOffset = 29; dayOffset >= 0; dayOffset--) {
    const date = daysAgoKey(dayOffset)
    // A believable streak shape: strong lately, a couple of missed days further back.
    const missedDay = dayOffset === 11 || dayOffset === 24
    if (missedDay) continue
    habits.forEach((habit, i) => {
      // Not every habit every day — roughly 60-90% depending on the habit — so the
      // weekly heatmap and "X of Y" counts look organic instead of a suspicious 100%.
      const skip = (dayOffset + i) % 5 === 0 && dayOffset > 2
      if (skip) return
      const value = habit.targetType === 'numeric' || habit.targetType === 'time' ? (habit.targetValue ?? 1) : 1
      completions.push({
        id: createId(),
        userId,
        habitId: habit.id,
        date,
        value,
        completedAt: `${date}T09:${String(10 + i).padStart(2, '0')}:00.000Z`,
        xpAwarded: 10,
      })
      xpFromHabits += 10
    })
  }
  await db.habitCompletions.bulkAdd(completions)

  // --- Today's tasks: a realistic mix of done/pending so "Make today count" previews
  // show both completed checkmarks and an active list.
  const taskDefs: Array<Pick<Task, 'title' | 'priority' | 'completed' | 'status'>> = [
    { title: 'Review pull requests', priority: 'high', completed: true, status: 'done' },
    { title: 'Morning workout', priority: 'medium', completed: true, status: 'done' },
    { title: 'Write weekly report', priority: 'high', completed: false, status: 'today' },
    { title: 'Plan next sprint', priority: 'medium', completed: false, status: 'today' },
    { title: 'Read 20 pages', priority: 'low', completed: false, status: 'today' },
    { title: 'Call the bank', priority: 'low', completed: false, status: 'upcoming' },
    { title: 'Prepare demo for investors', priority: 'urgent', completed: false, status: 'upcoming' },
    { title: 'Grocery run', priority: 'low', completed: true, status: 'done' },
    { title: 'Book dentist appointment', priority: 'medium', completed: false, status: 'upcoming' },
    { title: 'Submit tax documents', priority: 'high', completed: false, status: 'upcoming' },
  ]
  const tasks: Task[] = taskDefs.map((t, i) => ({
    id: createId(),
    userId,
    title: t.title,
    completed: t.completed,
    completedAt: t.completed ? nowIso : undefined,
    priority: t.priority,
    scheduledDate: t.status !== 'upcoming' ? todayKey() : undefined,
    tags: [],
    status: t.status,
    createdAt: nowIso,
    sortOrder: i,
  }))
  await db.tasks.bulkAdd(tasks)
  const xpFromTasks = taskDefs.filter((t) => t.completed).length * 15

  // --- Goals: a few in-flight, one of them close to done.
  const goals: Goal[] = [
    {
      id: createId(),
      userId,
      title: 'Ship the v2 launch',
      description: 'Public beta of the new onboarding flow.',
      category: 'career',
      timeframe: 'quarterly',
      year: now.getFullYear(),
      targetValue: 100,
      currentValue: 72,
      unit: '%',
      startDate: daysAgoKey(40),
      deadline: daysAgoKey(-20),
      priority: 'high',
      milestones: [
        { id: createId(), title: 'Design finalized', done: true },
        { id: createId(), title: 'Backend wired', done: true },
        { id: createId(), title: 'Beta testers onboarded', done: false },
      ],
      linkedHabitIds: [],
      archived: false,
      createdAt: daysAgoKey(40) + 'T08:00:00.000Z',
    },
    {
      id: createId(),
      userId,
      title: 'Run a 10k',
      category: 'health',
      timeframe: 'quarterly',
      year: now.getFullYear(),
      targetValue: 10,
      currentValue: 6.5,
      unit: 'km',
      startDate: daysAgoKey(35),
      deadline: daysAgoKey(-35),
      priority: 'medium',
      milestones: [
        { id: createId(), title: 'Run 5k without stopping', done: true },
        { id: createId(), title: 'Run 8k', done: false },
      ],
      linkedHabitIds: [],
      archived: false,
      createdAt: daysAgoKey(35) + 'T08:00:00.000Z',
    },
    {
      id: createId(),
      userId,
      title: 'Read 12 books this year',
      category: 'personal-growth',
      timeframe: 'yearly',
      year: now.getFullYear(),
      targetValue: 12,
      currentValue: 4,
      unit: 'books',
      startDate: `${now.getFullYear()}-01-01`,
      deadline: `${now.getFullYear()}-12-31`,
      priority: 'low',
      milestones: [],
      linkedHabitIds: [],
      archived: false,
      createdAt: `${now.getFullYear()}-01-02T08:00:00.000Z`,
    },
  ]
  await db.goals.bulkAdd(goals)

  // --- Projects: one active, one in review.
  const projects: Project[] = [
    {
      id: createId(),
      userId,
      title: 'Life OS v2 Launch',
      color: '#8FD0A6',
      status: 'in-progress',
      tasks: [
        { id: createId(), title: 'Landing page', done: true },
        { id: createId(), title: 'Interactive demo', done: true },
        { id: createId(), title: 'Beta invites', done: false },
      ],
      createdAt: daysAgoKey(40) + 'T08:00:00.000Z',
    },
    {
      id: createId(),
      userId,
      title: 'Personal Website Refresh',
      color: '#91B8ED',
      status: 'review',
      tasks: [
        { id: createId(), title: 'New portfolio copy', done: true },
        { id: createId(), title: 'Deploy', done: false },
      ],
      createdAt: daysAgoKey(20) + 'T08:00:00.000Z',
    },
  ]
  await db.projects.bulkAdd(projects)

  // --- Water: last 7 days, mostly on target.
  const waterLogs: WaterLog[] = []
  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = daysAgoKey(dayOffset)
    const amount = dayOffset === 0 ? 1400 : [1800, 2000, 2200, 1600, 2000, 2400, 1900][6 - dayOffset]
    waterLogs.push({ id: createId(), userId, date, amountMl: amount, loggedAt: `${date}T20:00:00.000Z` })
  }
  await db.waterLogs.bulkAdd(waterLogs)
  const xpFromWater = waterLogs.filter((w) => w.amountMl >= 2000).length * 20

  // --- Journal: a few reflective entries.
  const journalEntries: JournalEntry[] = [0, 1, 3].map((dayOffset) => {
    const date = daysAgoKey(dayOffset)
    return {
      id: createId(),
      userId,
      date,
      mood: ([4, 5, 3] as const)[[0, 1, 3].indexOf(dayOffset)],
      energy: 7,
      stress: 3,
      gratitude: ['A focused morning', 'A good coffee', 'Progress on the launch'],
      goodThings: ['Shipped the habit tracker demo'],
      reflection: 'Good momentum today — small consistent actions are compounding.',
      tags: ['work', 'growth'],
      prompts: {},
      createdAt: `${date}T21:00:00.000Z`,
      updatedAt: `${date}T21:00:00.000Z`,
    }
  })
  await db.journalEntries.bulkAdd(journalEntries)
  const xpFromJournal = journalEntries.length * 15

  // --- Notes.
  const notes: Note[] = [
    {
      id: createId(),
      userId,
      title: 'Launch checklist',
      content: 'Landing page copy, pricing page, demo seed data, analytics wiring.',
      tags: ['work'],
      pinned: true,
      createdAt: daysAgoKey(3) + 'T10:00:00.000Z',
      updatedAt: daysAgoKey(1) + 'T10:00:00.000Z',
    },
    {
      id: createId(),
      userId,
      title: 'Books to read next',
      content: 'Atomic Habits (reread), Deep Work, The Pragmatic Programmer.',
      tags: ['personal'],
      pinned: false,
      createdAt: daysAgoKey(10) + 'T10:00:00.000Z',
      updatedAt: daysAgoKey(10) + 'T10:00:00.000Z',
    },
  ]
  await db.notes.bulkAdd(notes)

  // --- Finance: a lightweight monthly snapshot, in INR to match this profile's settings.
  const financeTx: FinanceTransaction[] = [
    { id: createId(), userId, type: 'income', amount: 85000, currency: 'INR', category: 'Salary', date: daysAgoKey(5), recurring: true, recurrenceInterval: 'monthly' },
    { id: createId(), userId, type: 'expense', amount: 18000, currency: 'INR', category: 'Rent', date: daysAgoKey(5), recurring: true, recurrenceInterval: 'monthly' },
    { id: createId(), userId, type: 'expense', amount: 4200, currency: 'INR', category: 'Groceries', date: daysAgoKey(2), recurring: false },
    { id: createId(), userId, type: 'expense', amount: 1500, currency: 'INR', category: 'Subscriptions', date: daysAgoKey(1), recurring: true, recurrenceInterval: 'monthly' },
    { id: createId(), userId, type: 'savings', amount: 15000, currency: 'INR', category: 'Index fund SIP', date: daysAgoKey(5), recurring: true, recurrenceInterval: 'monthly' },
  ]
  await db.financeTransactions.bulkAdd(financeTx)

  // --- Achievements: a couple already unlocked, to populate the achievements page.
  const achievements: Achievement[] = [
    { id: createId(), userId, key: 'first-habit', title: 'First Step', description: 'Completed your first habit.', icon: 'sprout', unlockedAt: daysAgoKey(41) + 'T09:00:00.000Z' },
    { id: createId(), userId, key: 'streak-7', title: 'One Week Strong', description: 'Maintained a 7-day streak.', icon: 'flame', unlockedAt: daysAgoKey(15) + 'T09:00:00.000Z' },
    { id: createId(), userId, key: 'goal-milestone', title: 'Milestone Reached', description: 'Completed a goal milestone.', icon: 'target', unlockedAt: daysAgoKey(8) + 'T09:00:00.000Z' },
  ]
  await db.achievements.bulkAdd(achievements)

  // --- XP ledger: built from the exact rewards above, so profile.xp is never a
  // disconnected, made-up number — the achievements page / XP history reconcile.
  const totalXp = xpFromHabits + xpFromTasks + xpFromWater + xpFromJournal
  const xpTransactions: XpTransaction[] = [
    { id: createId(), userId, amount: xpFromHabits, reason: 'Habit completions', sourceType: 'habit', sourceId: 'demo:habits', createdAt: nowIso },
    { id: createId(), userId, amount: xpFromTasks, reason: 'Task completions', sourceType: 'task', sourceId: 'demo:tasks', createdAt: nowIso },
    { id: createId(), userId, amount: xpFromWater, reason: 'Water target hit', sourceType: 'water', sourceId: 'demo:water', createdAt: nowIso },
    { id: createId(), userId, amount: xpFromJournal, reason: 'Daily journaling', sourceType: 'journal', sourceId: 'demo:journal', createdAt: nowIso },
  ]
  await db.xpTransactions.bulkAdd(xpTransactions)

  await db.userProfiles.update(userId, { xp: totalXp, level: levelForXp(totalXp).level })

  return userId
}

/** Deletes every row this demo profile owns. Only ever called with a `demo-*` id (see
 *  createDemoUser) — never wired to touch a real guest or authenticated profile. */
export async function clearDemoUser(userId: string): Promise<void> {
  if (!userId.startsWith('demo-')) return
  await db.transaction(
    'rw',
    [
      db.userProfiles, db.appSettings, db.habits, db.habitCompletions, db.tasks, db.goals,
      db.projects, db.waterLogs, db.journalEntries, db.notes, db.financeTransactions,
      db.achievements, db.xpTransactions,
    ],
    async () => {
      await db.userProfiles.delete(userId)
      await db.appSettings.where('userId').equals(userId).delete()
      await db.habits.where('userId').equals(userId).delete()
      await db.habitCompletions.where('userId').equals(userId).delete()
      await db.tasks.where('userId').equals(userId).delete()
      await db.goals.where('userId').equals(userId).delete()
      await db.projects.where('userId').equals(userId).delete()
      await db.waterLogs.where('userId').equals(userId).delete()
      await db.journalEntries.where('userId').equals(userId).delete()
      await db.notes.where('userId').equals(userId).delete()
      await db.financeTransactions.where('userId').equals(userId).delete()
      await db.achievements.where('userId').equals(userId).delete()
      await db.xpTransactions.where('userId').equals(userId).delete()
    },
  )
}
