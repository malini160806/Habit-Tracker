# Architecture

## Overview

Life OS 2027 is **offline-first**: every feature works completely against a
local IndexedDB store (via Dexie.js) with zero backend. A NestJS + Postgres
backend exists to let a signed-in account persist the same data server-side
and sync across devices, but the client never *requires* it.

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  client/ (React + Vite)     │  REST  │  server/ (NestJS)             │
│  - UI, routing, animation   │◄──────►│  - Auth (JWT access+refresh)  │
│  - Dexie/IndexedDB (source  │        │  - Prisma + PostgreSQL        │
│    of truth in guest mode)  │        │  - Swagger docs at /docs      │
└─────────────────────────────┘        └──────────────────────────────┘
```

## Client

### Layering

- `app/` — shell: router, layout (sidebar/topbar/mobile nav), theme
  application, bootstrap (ensures a local profile exists before anything
  renders).
- `features/<domain>/` — one folder per sidebar destination (habits, garden,
  forest, bookshelf, journal, finance, dsa, ...). Each owns its page
  component(s), feature-specific widgets, and any feature-only logic that
  isn't reused elsewhere.
- `components/ui/` — generic, feature-agnostic primitives (Button, Card,
  Modal, Field, Toast, ProgressRing, TagListEditor, EmptyState, Skeleton).
- `components/widgets/` — small reusable pieces shared across features
  (QuickAddButton + its modals, WidgetCard, CelebrationHost,
  ContributionHeatmap).
- `lib/db/` — Dexie schema (`db.ts`), domain types (`types.ts`), and default
  seed data (`seed.ts`).
- `lib/actions/` — the only place that writes to Dexie for a given domain
  (habitActions, taskActions, goalActions, waterActions, wellnessActions,
  bookActions, focusActions, journalActions, vocabActions, backupActions).
  UI components call these rather than touching `db` directly, so XP rules,
  dedup logic, and side effects live in one place per domain.
- `lib/xp.ts` / `lib/achievements.ts` — the gamification engine. Every XP
  award is deduplicated by a stable `sourceId` (e.g. `habit:<id>:<date>`),
  so re-rendering or re-checking a box never double-awards. Achievements are
  checked opportunistically after every XP award.
- `lib/stores/` — Zustand stores for ephemeral UI state only (sidebar
  collapsed, toasts, confirm dialogs, celebration queue, current
  session/user id). Durable data never lives in Zustand — it lives in Dexie
  and is read reactively via `dexie-react-hooks`' `useLiveQuery`.

### Data flow

Every page/widget uses `useLiveQuery` to subscribe directly to Dexie. There
is no separate client-side cache layer: Dexie *is* the cache, and
IndexedDB's change events drive re-renders automatically. This keeps state
management simple and guarantees the UI never drifts from storage.

### Gamification engine

- `awardXp(userId, amount, reason, sourceType, sourceId)` inserts an
  `XpTransaction` keyed by a unique `sourceId`; a duplicate call is a no-op.
  This is what makes "check/uncheck/check" safe and what the backend's
  `XpService` mirrors (there, `sourceId` has a real unique DB constraint).
- Tree level is a pure function of total XP (`levelForXp`), so the UI never
  stores "level" as independently-mutable state that could drift.
- Garden plant growth stage is a pure function of the *cumulative* number of
  completions ever logged for that habit (`growthStageForCount`), not of a
  streak. This is deliberate: missing a day must never destroy progress,
  per the product requirement — streak is tracked and shown separately.

### Theming

Four themes are plain CSS custom-property sets switched via a
`data-theme` attribute on `<html>` (see `src/index.css` and
`app/theme/ThemeEffect.tsx`). Tailwind v4 reads those variables through
`@theme inline`, so every utility class (`bg-[var(--color-card)]`, etc.)
re-themes instantly with no re-render.

### Offline-first / PWA

All reads and writes go through Dexie; there is no network dependency for
any feature. A signed-in user's data additionally syncs to the server (see
below) — the client is the same whether or not a backend is reachable.

## Server

Mirrors the client's Dexie schema 1:1 in `prisma/schema.prisma` so a synced
account can store the same shape of data. Implemented as a fully worked
example covering the hardest parts of the pattern:

- `auth/` — register/login/refresh/logout with bcrypt password hashing,
  short-lived JWT access tokens (Bearer header) and longer-lived refresh
  tokens (httpOnly cookie, rotated on every use, individually revocable via
  a `RefreshToken` table keyed by a hashed `jti`).
- `users/` — profile + settings, guarded by the access-token strategy.
- `habits/` and `tasks/` — full CRUD + the completion/XP side effects,
  demonstrating per-user ownership checks (`ForbiddenException` if a row's
  `userId` doesn't match the caller) on every mutation.
- `common/xp/` — the same XP engine as the client, backed by a real unique
  constraint on `XpTransaction.sourceId` for race-safe deduplication.

The remaining domains (goals, journal, wellness, bookshelf, DSA, placement,
finance, vision board, notes, projects, achievements, ...) have complete
Prisma models ready to go — extending the pattern to each is mechanical:
DTO → service (ownership check + Prisma call) → controller → module import
in `app.module.ts`. See PROGRESS.md for exactly what's wired up today.

### Why offline-first instead of server-first

The brief asks for guest mode to be fully functional with zero backend, and
for the signature features (garden, forest, water tracker) to feel instant
and tactile. Building Dexie as the source of truth and the server as an
optional sync target — rather than the reverse — means every animation and
interaction is local-first and has zero network latency, while still
giving signed-in users cross-device continuity.
