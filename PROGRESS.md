# Progress Log — Life OS 2027

Single source of truth for what's built, what's stubbed, and what's left.
Update this after every phase.

## Status legend
- ✅ Done and working (verified: type-checks, builds, and/or tested)
- 🚧 Partially functional
- ⏳ Not started

## Verification run (most recent)
- Client: `tsc -b` clean, `npm run build` clean (incl. PWA service-worker
  generation), `npx vitest run` → 3 files / 19 tests passing, `npx
  playwright test` → 1/1 passing.
- Server: `tsc --noEmit` clean, `npm run build` (`nest build`) clean,
  `npx vitest run` → 3 files / 7 tests passing.
- Manual browser QA via Chrome automation on the dev server: onboarding →
  Today dashboard → habit completion (XP + garden plant growth confirmed
  visually) → water pour animation → theme switching (Midnight Garden ↔
  Warm Light, both readable/contrasted) all verified working with no
  console errors.
- **Not verified**: the NestJS backend's actual runtime against a live
  Postgres instance — this dev sandbox has neither Docker nor a local
  Postgres install. Schema is validated (`prisma validate`) and the code
  type-checks/builds; `docker compose up -d && npm run prisma:migrate` is
  the next step for whoever deploys this.
- **Not verified**: live responsive breakpoints (1440/1280/768/390) via
  real window resize — the browser-automation tool's `resize_window` did
  not change the window size in this environment (window appears to be
  maximized/snapped by the OS and resists programmatic resize). Responsive
  behavior is implemented throughout via standard Tailwind breakpoints
  (`sm:`/`md:`/`lg:`/`xl:`) and a dedicated mobile layout (hamburger drawer
  + bottom tab bar below `md`), but hasn't been visually confirmed at each
  exact width in this session.

## Phase 1 — Foundation ✅
- Monorepo layout (`client/`, `server/`), root docs, `.env.example`,
  `.gitignore`, `docker-compose.yml`.
- Vite + React 19 + TypeScript client; Tailwind v4 design system with 4
  themes (Midnight Garden, Obsidian Gold, Forest Green, Warm Light) as CSS
  custom properties swapped via `data-theme`.
- App shell: collapsible sidebar w/ all nav groups, topbar, mobile drawer +
  bottom tab bar, quick-add (task/note/journal).
- Dexie/IndexedDB schema (v1 + v2 with compound date indexes) and
  guest-mode bootstrap (auto-creates a local profile on first load).
- Zustand stores for session + UI-only state (toasts, confirm dialog,
  celebration queue, sidebar/mobile-nav).
- 14-step onboarding flow (name, year vision, top 5 goals, habits to
  build/quit, wake/sleep time, water/book targets, skills, career/finance
  goals, dashboard widget picker), skippable at any point, personalizes
  seeded habits/goals/widgets on completion.
- Today dashboard: header (greeting, live date/time, quote-of-the-day,
  streak, level, XP ring), full-width animated garden landscape, and a
  customizable bento grid (drag-to-reorder, show/hide, normal/wide resize,
  reset-to-default — persisted per user in `appSettings`).

## Phase 2 — Signature features ✅
- **Habit Garden**: SVG day/night/season landscape (sunrise/day/sunset/
  night sky gradients, mountains, hills, cottage with lit windows at
  night, clouds, birds, butterflies, fireflies, falling autumn leaves,
  stars), per-habit plant (8 types incl. custom "fern"), 7 growth stages
  driven by cumulative completion count (never regresses on a missed day —
  streak is tracked separately), date-travel view of past days.
- **Habit tracker**: full CRUD, daily/weekdays/custom-weekday/weekly
  frequency, boolean/numeric/time targets, positive/negative polarity,
  archive/restore/delete, per-habit detail view (35-day history grid,
  current + longest streak, completion %).
- **Water tracker**: illustrated glass with animated fill, wave-surface
  motion, bubbles, ice cubes, jug-pour animation with a stream, splash
  effect, +/- controls, ml/glass units, custom daily target.
- **Virtual Forest / XP system**: 10-level tree (Seed → Magical Forest)
  grown purely from total XP, animated SVG tree with falling blossom
  petals at higher levels, forest collection gallery (locked/unlocked),
  XP transaction history. XP rewards match the spec exactly (habit 10,
  task 15, focus session 25, all-daily-priorities 30, water target 20,
  exercise target 25, journal 15, reading 20, all-daily-habits 50, 7-day
  streak 100, 30-day streak 500, major goal 500) and are deduplicated by a
  stable `sourceId` so toggling a checkbox on/off never double-awards (and
  un-completing a habit correctly claws back the all-habits bonus too).
- **Achievements**: 18 unlockable achievements checked opportunistically
  after every XP award, each triggers a toast + confetti celebration.

## Phase 3 — Productivity + growth modules ✅
- Tasks: list + Kanban views, filters (today/upcoming/overdue/completed/
  inbox), priority, due/scheduled dates, recurrence, drag-and-drop between
  Kanban columns.
- My Week: 7-day planner with drag-and-drop rescheduling, weekly progress.
- Calendar: month grid with task/habit activity dots, day detail panel.
- Goals: yearly/quarterly/monthly/weekly/daily timeframes, 10 categories,
  milestones, progress bump controls; Annual Overview ("Where you're
  headed") with year-vision callout, completion/at-risk stats, per-goal
  progress rings and days-remaining — works for any year, nothing
  hardcoded.
- Projects: lightweight Kanban (planning/in-progress/review/done) with
  inline sub-tasks.
- Digital Bookshelf: wooden-shelf illustration with proportionally-sized
  3D-style spines grouped by shelf (reading/want-to-read/completed/
  paused), book detail panel (rating, quotes, notes, page-progress
  buttons), annual reading-challenge ring.
- Focus Timer: Pomodoro (25/5/15 + custom), fully timestamp-based so a
  refresh/tab-switch/sleep never resets progress, pause/resume via a
  persisted paused-time accumulator, fullscreen mode, session history.
- Meditation: animated breathing flower (4s inhale/hold/exhale), 1/3/5/10
  minute sessions, auto-completes a "lotus" habit if one exists.
- Journal: 5 daily prompts, free writing, three-good-things, tags, past-
  entry browser with search, date-travel editing.
- Mood ("How are you, really?"): 5-level mood, energy/stress sliders,
  gratitude, 14-day mood trend chart, monthly mood calendar heatmap.
- Health/Sleep/Wellness: water/exercise/sleep/screen-time logging with
  7–14 day Recharts trend charts.

## Phase 4 — Career + finance + analytics ✅
- DSA Tracker: full CRUD, difficulty/topic/pattern/language, solved
  toggle, topic-wise bar chart, revision-due filter.
- Placement Tracker: Kanban pipeline (applied → OA → technical → HR →
  offer/rejected) with drag-and-drop, referral flag, notes.
- Learning: 8 fixed learning tracks with progress status, plus a full
  vocabulary module (5-field word entry, spaced-repetition flashcard
  review with a 6-box interval scheduler, mastery bars).
- Skill Development: user's custom skill list (from onboarding or added
  later) with per-skill progress tracking.
- Freelancing: clients, projects, payment tracking, revenue/pending
  summary cards.
- Finance: income/expense/savings transactions, category pie chart,
  6-month income-vs-expense bar chart, savings rate, CSV export,
  currency from Settings (defaults to INR, user-editable).
- Vision Board: Pinterest-style draggable (Framer Motion drag) and
  resizable (corner-handle pointer-drag) cards — image upload (FileReader
  data URL), quote, and text cards, optional goal linking, fullscreen.
- Analytics: GitHub-style contribution heatmap (13 weeks of habit
  completions), life-balance radar chart (8 categories, computed from real
  logged data — not fake), 30-day XP trend line, summary stat cards (total
  XP, task completion rate, focus hours, habits completed).

## Phase 5 — Backend 🚧
- NestJS scaffolded (Nest 12, ESM, Vitest for tests), Prisma 6 +
  PostgreSQL, Docker Compose for local Postgres, Swagger at `/docs`.
- Complete Prisma schema mirroring every client Dexie table 1:1 (27
  models), with per-user indexes/compound-unique constraints matching the
  client's dedup rules (`HabitCompletion[habitId,date]`,
  `XpTransaction.sourceId`, `JournalEntry/SleepLog/WellnessLog
  [userId,date]`).
- Fully implemented and tested: JWT auth (bcrypt password hashing,
  short-lived access token via Bearer header, rotating httpOnly-cookie
  refresh token with per-session revocation via a hashed `jti`), Users
  (profile + settings), Habits (full CRUD + completion toggle + XP engine
  + all-habits bonus, ownership-checked on every mutation), Tasks (full
  CRUD + completion toggle + XP).
- Global `ValidationPipe` (whitelist + transform), `helmet`, CORS with
  credentials, rate limiting (`@nestjs/throttler`).
- ⏳ Not yet wired into NestJS modules (schema ready, pattern established):
  goals, journal, wellness logs, books, focus sessions, DSA, placement,
  vocabulary, freelance, finance, notes, projects, vision board,
  achievements. Each is a mechanical repeat of the Habits/Tasks pattern.
- ⏳ Client ↔ server sync layer (reconciling Dexie with Postgres when a
  guest signs up, and keeping them in sync afterward) is designed for but
  not implemented — `lib/actions/backupActions.ts`'s JSON export/import is
  the manual stand-in today.

## Phase 6 — Polish 🚧
- ✅ PWA: manifest + generated service worker (Workbox, `autoUpdate`),
  installable icon set (192/512/maskable/apple-touch), works fully
  offline (it already did, via Dexie — the SW now also caches the app
  shell).
- ✅ Automated tests: 19 client unit tests (XP engine incl. dedup/revoke,
  habit due-date logic, streak computation, all-habits-bonus edge case,
  garden growth-stage/season/time-of-day logic) + 1 Playwright e2e test
  covering the critical path (onboarding skip → dashboard renders → habit
  completion → XP awarded, run against a real production build in
  Chromium). 7 server unit tests (XP level thresholds, habit due-date
  logic).
- ✅ Toasts, confirm dialogs (used for every destructive action: delete
  habit/task/goal/book/project/note, reset data, delete account), loading
  skeletons, empty states, reduced-motion support (`prefers-reduced-
  motion` + an explicit Settings toggle), keyboard-dismissible modals.
- ⏳ AI assistant module — not started. Architecture note: it must be a
  server-only proxy (API key never in client code) gated behind the
  existing `appSettings.aiConsent` flag, which is already modeled and
  exposed in Settings but unused today.
- ⏳ Responsive QA at the four specified breakpoints — implemented via
  Tailwind responsive utilities throughout, but not visually confirmed at
  each exact width in this session (see "Verification run" above for why).

## Notable fixes made during build/QA
- Two Dexie queries (`tasks.where('priorityForDate')`, a `parentTaskId`
  cleanup delete) used non-indexed fields and threw at runtime — caught via
  live browser testing, fixed to filter in JS off an indexed field instead.
- Added a v2 Dexie migration with compound `[userId+date]` indexes after
  seeing Dexie's own "would benefit from a compound index" warnings in the
  console for the half-dozen stores queried that way on nearly every page.
- Three components initialized `useState` from a prop/live-query value
  that resolves asynchronously (`SettingsPage` name field, `SleepPage`
  bedtime/wake time, `BookDetailModal` notes) — the state silently never
  updated once the real data arrived. Fixed with a `useEffect` sync in
  each; confirmed the Settings name field via a live browser screenshot.
- `toggleHabitCompletion`'s "un-complete" path revoked the single habit's
  XP but not the "all daily habits complete" bonus XP — meaning you could
  earn+keep the +50 bonus, then uncheck a habit and still have it. Fixed
  on both the client and the (mirrored) server implementation; added a
  regression test for it.
- `AchievementsPage` used `import * as Icons from 'lucide-react'` to look
  up an icon by name at runtime, which pulled the *entire* icon library
  into one chunk (886 KB). Replaced with an explicit small icon map —
  chunk dropped to ~2 KB.

## Phase 7 — Cloud sync integration (frontend ↔ deployed backend) 🚧

Started 2026-12-21. Full scope requested: typed API client, full auth,
guest→account migration for all 27 domains, continuous bidirectional
offline sync (cursors/tombstones/conflict resolution) for all 27 domains,
remaining 23 backend modules, and an 18-scenario test matrix. That is
multiple weeks of work; it is being built in honest, verified slices
instead of claimed wholesale. This section is the live checklist —
update the checkboxes as work lands, do not mark done without an actual
build/test run backing it.

### This pass's scope (real, implemented + verified)
- [x] Centralized typed API client (`client/src/lib/api/client.ts`) — env-based
      URL, credentials, in-memory access token, mutex'd refresh-on-401,
      cold-start timeout+bounded retry, guest-mode short-circuit when API
      unset/unreachable, cross-tab token broadcast. Build-verified; the
      cold-start error path was live-verified in-browser (see below).
- [x] Full auth wired to UI: register/login/logout/persistent session via
      silent refresh on boot/multi-tab broadcast/profile edit/guest
      preserved — added as an "Account & cloud sync" section in Settings,
      no redesign. Backend half (register/login/refresh-rotation/logout/
      post-logout-rejection/GET me) **live-verified against the deployed
      Render+Neon production backend** with an isolated throwaway test
      account. Frontend half build-verified + live-rendered in-browser
      (modal, validation, loading/error states); the actual network
      round-trip from the local dev client hit CORS (Render's CORS_ORIGIN
      only allow-lists the Vercel origin, not localhost) — expected given
      how it's configured, not a code bug, and does not occur in the real
      Vercel→Render path once this is deployed.
- [x] Guest→account migration **scoped to Habits + Tasks + Habit
      Completions only** (the only two domains the backend implements
      today) — detect local data, show a count summary, offer JSON backup
      download first, idempotent upload (client-supplied UUIDs, upsert
      semantics, safe to retry), new local Dexie rows written under the
      server account's userId, original guest rows left untouched. Build-
      verified + code-reviewed; **not live-tested end-to-end** (needs this
      code deployed first — see "Remaining" below).
- [x] Backend: habits/tasks `create` accepts an optional client id (upsert
      semantics) + new `POST /habits/bulk-import`,
      `POST /habits/completions/bulk-import`, `POST /tasks/bulk-import`
      endpoints, ownership-checked, XP re-awarded idempotently via the
      existing `sourceId` unique constraint. No new Prisma migration
      needed (id columns already accept client-supplied values). Server
      build-verified + route-mapping-verified (live boot log); **not yet
      live-tested against a real DB** (this session's local DNS to Neon
      was flaky again — see below) — not deployed to Render yet either.
- [x] Build + unit tests pass on both client (19/19) and server (7/7) —
      actually executed, see final report for exact commands/output.

### Bonus fix landed this pass (found while diagnosing local DB access)
`server/.env`'s `DATABASE_URL` had `channel_binding=require`, which is
incompatible with Prisma's connector in at least one routing path
(confirmed: a raw-IP connection test got past the DNS problem but then
failed with "server did not use channel binding" — a real, independent
bug, not a DNS symptom). Removed it, kept `sslmode=require` (still fully
encrypted) + `connect_timeout=30`. **This is only applied to the local
`server/.env` so far — the deployed Render instance's `DATABASE_URL` env
var likely still has `channel_binding=require` and should be updated in
the Render dashboard too.** `.env.example` updated with a warning comment.

### Explicitly deferred (not implemented this pass — see "Continuation" below)
- Continuous background bidirectional sync engine (sync queue, cursors,
  tombstones, version-based conflict resolution, cross-tab coordination
  beyond auth token broadcast) for any domain. What ships this pass is a
  **one-time, manually-triggered, one-way upload** of guest data on
  login/signup for habits/tasks only — not ongoing two-way sync, not
  cross-device live updates, not for the other 25 domains.
- The other 23 backend modules (goals, journal, wellness, books, focus,
  dsa, placement, vocab, freelance, finance, notes, projects,
  visionboard, achievements, ...) — still schema-ready, still not wired
  into NestJS controllers. Pattern to follow is unchanged from Phase 5's
  note above.
- Full 18-scenario test matrix from the request — only the scenarios
  that are actually implemented this pass get actually tested (see final
  report in-conversation for the exact list); the rest are honestly
  marked not-yet-applicable rather than claimed passing.

### Continuation instructions (if resuming this work later)
1. Read this section + the in-conversation final report for exactly
   what shipped and what was verified.
2. Next highest-value slice: pick ONE more domain (suggest: Goals, since
   it's read on the Today dashboard and Annual Overview) and repeat the
   exact Habits/Tasks pattern — DTO `id` field, bulk-import endpoint,
   service upsert, then a client repository + migration hook for it.
3. The real architectural gap for *continuous* sync (vs. this pass's
   one-shot upload) is: a mutation queue in Dexie (table of pending
   ops), a `updatedAt`/version column per server row for conflict
   detection, and a `GET /sync/changes?since=<cursor>` style pull
   endpoint per domain. None of that exists yet — building it generically
   once (one queue + one cursor mechanism reused by every domain) rather
   than per-domain is the efficient path, and should happen before
   wiring more domains one-by-one.

## Resuming this project
Read this file top to bottom, then `ARCHITECTURE.md` for how the pieces
fit together and `IMPLEMENTATION_PLAN.md` for what each phase actually
meant. The biggest next piece of work is finishing the backend's
remaining resource modules (mechanical, see DATABASE.md's extension
recipe) and then the client↔server sync layer; after that, AI assistant
and full responsive QA.
