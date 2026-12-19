# Implementation Plan

Six phases, each ending in a type-check + build + test pass before moving
on. Live status of each item is tracked in [PROGRESS.md](./PROGRESS.md) —
this file is the plan, that file is the ledger.

## Phase 1 — Foundation
Project init, Tailwind v4 design system + 4 themes, app shell (sidebar,
topbar, mobile nav), Dexie persistence layer, Zustand UI stores, onboarding
flow, Today dashboard shell with the full bento widget registry.

## Phase 2 — Signature features
Interactive habit garden (day/night cycle, seasons, per-habit plants,
growth stages), full habit tracker CRUD, animated water tracker (pour/
ripple/bubbles), virtual forest + XP/level system, achievements engine with
celebration/confetti.

## Phase 3 — Productivity + growth modules
Tasks (list/kanban), weekly planner, calendar, goals (yearly→daily) +
annual overview, digital bookshelf, focus timer (Pomodoro, timestamp-
based) + breathing exercise, journal, mood tracker, wellness (sleep/
exercise/screen time).

## Phase 4 — Career + finance + analytics
DSA tracker, placement tracker, vocabulary (spaced repetition), freelance
tracker, finance tracker, vision board, analytics (contribution heatmap,
life-balance radar, trend charts).

## Phase 5 — Backend
NestJS + PostgreSQL + Prisma, JWT auth (access + refresh, rotation,
revocation), Swagger docs, Docker Compose for local Postgres. Fully wired
for auth/users/habits/tasks as the worked example; remaining domains have
complete Prisma models and follow the same mechanical pattern to finish
(see ARCHITECTURE.md → "Server").

## Phase 6 — Polish
Optional AI module (server-proxied, consent-gated, never a client-side
key), PWA manifest + icons, automated tests (Vitest unit tests on both
client and server, one Playwright end-to-end flow covering onboarding →
habit completion → XP award), responsive QA across breakpoints.

## Known gaps / deliberately deferred

- Client-side sync layer that reconciles Dexie with the backend when a
  guest converts to an account is designed for (see `lib/actions/
  backupActions.ts` for the JSON export/import that underlies manual
  backup/restore) but automatic bidirectional sync is not implemented —
  this is the single largest remaining piece of work.
- Only `habits` and `tasks` have full backend CRUD; the rest of the Prisma
  schema is defined and ready but not yet wired into NestJS modules.
- Full cross-device Playwright coverage is limited to one critical path
  (onboarding → first habit completion → XP awarded) rather than every
  flow, given the size of the feature surface.
- This development environment has neither Docker nor a local PostgreSQL
  install, so the backend has been verified via `tsc`, `nest build`, and
  Vitest unit tests on pure logic, but not against a live database —
  running `docker compose up -d && npm run prisma:migrate` is the next
  step for whoever deploys this.
