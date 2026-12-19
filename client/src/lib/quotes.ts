export const QUOTES: string[] = [
  'Small daily improvements lead to staggering long-term results.',
  'You do not rise to the level of your goals; you fall to the level of your systems.',
  'The secret of getting ahead is getting started.',
  'Discipline is choosing between what you want now and what you want most.',
  'A garden grows one seed, one season, at a time — so does a life.',
  'Progress, not perfection.',
  'Every habit you keep is a vote for the person you are becoming.',
  'Rest is part of the climb, not a detour from it.',
  'What you repeat, you become.',
  'Today is a fresh page — write something you are proud of.',
  'Consistency turns ordinary days into an extraordinary life.',
  'Plant it. Water it. Trust the process.',
  'Small steps every day beat giant leaps once in a while.',
  'Your future is built in the quiet, unremarkable moments of today.',
  'Growth is rarely loud. It happens while you keep showing up.',
]

export function quoteOfTheDay(date: Date = new Date()): string {
  const key = date.toISOString().slice(0, 10)
  const seed = Array.from(key).reduce((a, c) => a + c.charCodeAt(0), 0)
  return QUOTES[seed % QUOTES.length]
}
