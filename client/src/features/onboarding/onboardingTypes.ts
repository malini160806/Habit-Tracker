export interface OnboardingData {
  name: string
  yearVision: string
  topGoals: string[]
  habitsToBuild: string[]
  habitsToQuit: string[]
  wakeTime: string
  sleepTime: string
  waterTargetMl: number
  bookTargetPerYear: number
  skillsToLearn: string[]
  careerGoalsText: string
  financeGoalsText: string
  widgets: string[]
}

export const DEFAULT_ONBOARDING: OnboardingData = {
  name: '',
  yearVision: '',
  topGoals: ['', '', '', '', ''],
  habitsToBuild: [],
  habitsToQuit: [],
  wakeTime: '06:30',
  sleepTime: '22:30',
  waterTargetMl: 2000,
  bookTargetPerYear: 12,
  skillsToLearn: [],
  careerGoalsText: '',
  financeGoalsText: '',
  widgets: ['priorities', 'habits', 'garden', 'water', 'focus', 'mood', 'journal', 'goals', 'streaks', 'stats'],
}

export const ALL_WIDGETS = [
  { id: 'priorities', label: "Today's top 3 priorities" },
  { id: 'checklist', label: 'Daily task checklist' },
  { id: 'habits', label: 'Interactive habit tracker' },
  { id: 'water', label: 'Water tracker' },
  { id: 'sleep', label: 'Sleep tracker' },
  { id: 'exercise', label: 'Exercise tracker' },
  { id: 'reading', label: 'Reading progress' },
  { id: 'mood', label: 'Mood check-in' },
  { id: 'energy', label: 'Energy level' },
  { id: 'focus', label: 'Focus timer' },
  { id: 'journal', label: 'Daily journal' },
  { id: 'braindump', label: 'Brain dump' },
  { id: 'deadlines', label: 'Upcoming deadlines' },
  { id: 'streaks', label: 'Habit streaks' },
  { id: 'stats', label: 'Daily statistics' },
  { id: 'goals', label: 'Current goals' },
  { id: 'tree', label: 'Virtual tree' },
  { id: 'gratitude', label: 'Daily gratitude' },
  { id: 'notes', label: 'Quick notes' },
  { id: 'consistency', label: 'Weekly consistency' },
]
