# Requirements

Condensed from the product brief. See PROGRESS.md for what is implemented.

## Core pillars
1. **Today dashboard** — personalized bento grid, XP/level/streak header,
   animated garden landscape, customizable/draggable widgets.
2. **Habit Garden** — signature feature. Day/night cycle landscape; each
   habit is a plant; completing a habit waters/grows it through stages
   (seed → sprout → small plant → growing → bud → bloom → mature).
3. **Habit tracker** — CRUD, frequencies (daily/weekly/custom/weekday),
   numeric/time targets, positive/negative habits, streaks, calendar.
4. **Water tracker** — illustrated glass + jug pour animation, bubbles,
   ripples, history/weekly chart.
5. **Virtual forest & XP** — tree grows through 10 levels via XP earned
   from habits/tasks/focus/goals; achievement badges; confetti celebrations.
6. **Bookshelf** — illustrated shelf, book CRUD, reading progress/streak.
7. **Goals** — yearly→daily hierarchy, categories, milestones, annual
   "Where you're headed" overview.
8. **Mood & Journal** — 5-level mood, energy/stress sliders, gratitude,
   prompts, mood calendar/heatmap.
9. **Focus & Meditation** — timestamp-based Pomodoro (survives refresh/
   sleep/tab switch), breathing exercise animation.
10. **Wellness** — water/sleep/exercise/screen time tracking + charts.
11. **Tasks & Calendar** — list/kanban/calendar views, weekly planner with
    time blocking, recurring tasks, subtasks.
12. **Career module** — DSA tracker (spaced repetition), placement
    tracker (pipeline stages), learning tracker, vocabulary (flashcards +
    quiz), freelance tracker (clients/projects/payments).
13. **Finance tracker** — income/expense/savings, budgets, recurring
    expenses, CSV export, INR default currency (customizable).
14. **Analytics** — GitHub-style heatmap, life-balance radar, productivity
    trends, streaks, XP history.
15. **Vision board** — Pinterest-style drag/resize cards, linked to goals.
16. **AI assistant (optional)** — server-proxied (Gemini/OpenAI), never a
    frontend API key, explicit consent before sending journal/wellness data.
17. **Settings & data** — themes, timezone, currency, backup/restore
    (JSON), CSV export, reduced motion, account deletion.

## Non-functional requirements
- Offline-first (Dexie/IndexedDB), PWA installable, syncs when online.
- Multi-user with isolated data; guest mode works with zero backend.
- Strict TypeScript, modular components, responsive (390px → 1440px+).
- No fake stats, no placeholder pages, every control persists real data.
- Accessible (keyboard nav, reduced-motion support), toasts, confirmations,
  loading skeletons, empty states.

## Explicitly out of scope for v1 (documented, not hidden)
- Native mobile apps (PWA covers mobile usage).
- Multi-language i18n (English only, locale-aware date/number formatting).
- Payment/subscription billing (architecture allows adding it later).
