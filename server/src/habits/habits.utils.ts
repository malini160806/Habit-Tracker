import type { Habit } from '@prisma/client';

export function isHabitDueOn(habit: Pick<Habit, 'frequency' | 'weekdays'>, date: Date): boolean {
  if (habit.frequency === 'daily') return true;
  const dow = date.getDay();
  if (habit.frequency === 'weekdays') return dow >= 1 && dow <= 5;
  if (habit.frequency === 'weekly' || habit.frequency === 'custom') {
    return habit.weekdays?.includes(dow) ?? true;
  }
  return true;
}
