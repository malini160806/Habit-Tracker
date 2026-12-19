import { format, parseISO, differenceInCalendarDays, startOfWeek, addDays } from 'date-fns'

/** Canonical "day key" used everywhere habits/logs are bucketed by day. */
export function todayKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd')
}

export function dayKey(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

export function parseDayKey(key: string): Date {
  return parseISO(key)
}

export function daysAgoKey(n: number, from: Date = new Date()): string {
  const d = new Date(from)
  d.setDate(d.getDate() - n)
  return todayKey(d)
}

export function isSameDayKey(a: string, b: string): boolean {
  return a === b
}

export function daysBetween(aKey: string, bKey: string): number {
  return differenceInCalendarDays(parseISO(bKey), parseISO(aKey))
}

export function weekDays(startDow: 0 | 1 = 1, from: Date = new Date()): Date[] {
  const start = startOfWeek(from, { weekStartsOn: startDow })
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function getPartOfDay(date: Date = new Date()): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = date.getHours()
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'afternoon'
  if (hour >= 17 && hour < 20) return 'evening'
  return 'night'
}

export function greeting(date: Date = new Date()): string {
  const part = getPartOfDay(date)
  switch (part) {
    case 'morning':
      return 'Good morning'
    case 'afternoon':
      return 'Good afternoon'
    case 'evening':
      return 'Good evening'
    default:
      return 'Good night'
  }
}
