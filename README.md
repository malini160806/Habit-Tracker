# Life OS 2027

An all-in-one, gamified personal productivity app: habit tracking with a
living animated garden, a virtual forest that grows with your XP, tasks,
goals, journaling, wellness, career tracking, finance, and analytics — all
wrapped in a calm, premium, dark-purple-and-gold interface.

## Monorepo layout

```
client/   React + Vite + TypeScript frontend (offline-first, PWA, guest mode)
server/   NestJS + PostgreSQL + Prisma backend (auth, sync, optional AI proxy)
```

## Quick start (frontend only / guest mode)

```bash
cd client
npm install
npm run dev
```

The app works fully without the backend: all data is stored locally in
IndexedDB (via Dexie). Signing in to an account layers on cross-device sync.

## Quick start (full stack)

```bash
docker compose up -d        # Postgres
cd server && npm install && npx prisma migrate dev && npm run start:dev
cd ../client && npm install && npm run dev
```

## Documentation

- [REQUIREMENTS.md](./REQUIREMENTS.md) — full feature spec
- [ARCHITECTURE.md](./ARCHITECTURE.md) — system design, data flow, module map
- [DATABASE.md](./DATABASE.md) — Dexie (client) + Prisma/Postgres (server) schemas
- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md) — phased build plan
- [PROGRESS.md](./PROGRESS.md) — live status, updated after every phase

## Tech stack

**Client:** React, Vite, TypeScript, Tailwind CSS v4, Framer Motion, GSAP,
Recharts, Zustand, React Router, React Hook Form + Zod, date-fns, Dexie.js,
Canvas Confetti, Lucide React.

**Server:** NestJS, PostgreSQL, Prisma, JWT (access + refresh), Swagger.
