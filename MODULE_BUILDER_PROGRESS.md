# Workspace Builder — Progress

Status as of this phase. Read alongside `MODULE_CUSTOMIZATION_MATRIX.md` (the
audit that motivated this work) and the root `PROGRESS.md`/`SYNC_COVERAGE.md`
for the rest of the app. This file will be kept current as later phases land.

## What this is

A generic, config-driven "build your own module" system that sits alongside
the 27 existing built-in modules without touching their code. A user can
describe what they want to track in plain language, pick a template, or start
blank; the engine produces an editable field/view/dashboard-widget config;
confirming creates a real, working tracker — its own sidebar entry, its own
record CRUD, its own dashboard widget — all rendered by one reusable set of
components, not a generated source file per module.

## What's implemented and verified working (live-tested in a demo session)

**Generation engine** (`client/src/lib/moduleEngine/`)
- `fieldTypes.ts` — allowlist of 21 field types (short/long text, number,
  currency, percentage, date/time/datetime, dropdown, multi-select, checkbox,
  radio, rating, progress, url, email, phone, duration, tags, status,
  priority, color).
- `icons.ts` — small explicit icon allowlist (not a dynamic `import *`, which
  project memory already flagged as a chunk-size regression once before).
- `schema.ts` — Zod validation enforcing the field-type allowlist and a
  per-field record-value validator; every generated/synced/user-edited config
  passes through this before being written or rendered.
- `archetypes.ts` + `generateTemplate.ts` — the "describe what you want"
  engine. No AI provider is configured anywhere in this repo (checked), so
  this is the full implementation, not a fallback: keyword matching against
  9 archetypes (skill practice, exam prep, finance, small business, fitness,
  reading, attendance, event planning, daily routine) plus a generic
  fallback, with lightweight signal extraction (duration in days/weeks/
  months, "N <noun>" target counts, bare years). The preview always
  discloses *"Generated using the template engine (no AI provider is
  configured)"* per spec — never silently pretends to be AI-generated.
  Verified live: "I want to learn guitar in 90 days" correctly produced a
  Guitar Learning module with a "90-day progress" dashboard widget (the `90
  days` signal was genuinely extracted, not hardcoded).

**Data model** — additive only, no existing table touched
- Client (Dexie, `db.ts` version 4): `moduleDefinitions`, `moduleRecords`,
  `workspaceSections`. Soft-delete only (`hiddenAt`/`archivedAt`/`deletedAt`
  timestamps) — nothing is ever hard-deleted except via the explicit
  Trash → "Delete forever" action.
- Server (`schema.prisma`): matching `WorkspaceSection`, `ModuleDefinition`,
  `ModuleRecord` models, JSONB for field/view/widget config and record data.
  **Schema change only — not yet migrated.** The migration SQL has been
  generated (schema-diff, no shadow DB needed) and written to
  `server/prisma/migrations/20261226120000_workspace_builder/migration.sql`
  for review. It is purely additive (3 new `CREATE TABLE`s + their indexes
  and foreign keys; zero `ALTER`/`DROP` on any existing table). **It has not
  been applied to the live Neon database** — that requires your explicit
  approval per your own standing instruction, and I did not run `migrate
  deploy`.

**CRUD & actions** (`client/src/lib/actions/moduleActions.ts`)
- Full create/update for modules, records, and sections, following the exact
  same guest-vs-synced / sync-queue-enqueue pattern every other action file
  in this codebase already uses (`projectActions.ts` etc.) — not a new
  pattern.
- Three distinct removal actions per spec: **Hide** (nav only, instant
  restore), **Archive**, **Delete** (moves to Trash with a record count
  shown before confirming; permanent delete is a separate, explicitly
  confirmed action from Trash). Section delete reassigns contained modules
  to "unsectioned" rather than cascading.

**UI** (`client/src/features/moduleBuilder/`)
- `CreateModuleModal` — the 3-option flow (Describe / Template / Blank) →
  live, fully editable preview (name, icon, color, section, fields via
  `FieldBuilder`, dashboard widgets with remove buttons, "show on
  dashboard" toggle) → Regenerate / Create. Verified live end-to-end.
- `FieldBuilder` — add/edit/delete/reorder fields, type switcher, required/
  show-in-table toggles, inline options editor for choice-based types.
- `EditModuleModal` — same editor, reused for editing an existing module;
  warns before saving if a field removal would orphan existing record data
  (data is kept, just no longer rendered — never silently destroyed).
- `DynamicModulePage` (route `/m/:moduleId`) — one reusable renderer for
  every custom module: table view and card view, add/edit/delete record.
  Verified live: created a record, edited it, both views render correctly.
- `DynamicRecordModal` — renders a real input per field type (date picker,
  number, dropdown from the field's own options, multi-select chips, star
  rating, progress slider, tag input, color swatches, etc.), validates
  against the module's field config, surfaces per-field errors.
- `ModuleContextMenu` / `SectionContextMenu` — three-dot menus (Open, Edit,
  Pin, Hide, Archive, Delete for modules; Add module, Rename, Delete for
  sections). **Bug found and fixed during live testing**: the dropdown was
  first implemented as a plain CSS-absolute child, which got clipped by the
  sidebar's own `overflow-y-auto` the moment it would render near the bottom
  of the visible scroll area. Fixed by portaling it to `document.body`
  (`ContextMenuPortal.tsx`), positioned from the trigger's own bounding
  rect — same pattern `Modal.tsx`/`MobileNav.tsx` already use. **Second bug
  found in the same session**: the portal's outside-click listener used
  `mousedown`, checked only against the trigger button's own subtree, and
  so treated every click inside the (now-portaled, DOM-detached) menu as "an
  outside click" — closing the menu *before* the clicked item's own `onClick`
  could fire, silently no-op'ing every single menu action (Delete appeared
  to do nothing; confirmed by testing it directly). Fixed by also exempting
  the portaled menu's own ref from the outside-click check. Both fixes
  verified live afterward (Delete → Trash → Restore cycle works correctly).
- Sidebar/MobileNav — custom `WorkspaceSection`s and unsectioned modules
  render below the fixed `NAV_GROUPS`, with "+ Create Module" / "+ Create
  Section" entry points. Verified live, including the exact "Creative Work"
  re-sectioning example from the spec.
- Dashboard — `ModuleSummaryWidget` renders real computed stats (count, sum,
  average, completion rate, progress-toward-target) from a module's own
  records, appended below the existing fixed widget grid on Today. Verified
  live: after logging one practice session, the widget correctly showed
  "1 / 29 min / 0%", not fabricated numbers.
- Settings → `WorkspaceTrashSection` — lists hidden/archived/deleted modules
  and deleted sections with Restore (and Delete forever for trashed items).
  Verified live.

**Sync wiring (client side only, so far)**
- `moduleDefinition` / `moduleRecord` / `workspaceSection` added to
  `SyncEntityType`, `syncEntities.ts`'s `TABLE_FOR_ENTITY` map, and
  `syncEngine.ts`'s `ALL_TABLES`. `moduleActions.ts` already enqueues
  mutations through the existing `syncQueue`/`syncManager` exactly like every
  other entity. **This is plumbing only** — there is no server-side handler
  or `push.dto.ts` registration yet, so a push for these entities would
  currently 400 against the live server (per the exact gotcha already
  documented in project memory for Goals/Projects). Nothing will silently
  break: guest-mode usage is fully unaffected (no sync queue writes), and
  an unsynced push attempt fails loudly rather than corrupting data.

## Explicitly NOT done in this phase — next steps, in priority order

1. **Apply the migration.** Review
   `server/prisma/migrations/20261226120000_workspace_builder/migration.sql`
   and run `npx prisma migrate deploy` against Neon when you're ready — only
   then does server-side persistence for these entities exist at all.
2. **Server-side CRUD + sync handlers** for the three new entities (NestJS
   controller/service mirroring `server/src/habits/`, plus
   `module-definition.handler.ts` etc. registered in `sync.service.ts`'s
   handler map and `push.dto.ts`'s `SYNC_ENTITY_TYPES` — the exact two-places
   gotcha already documented in project memory for Goals/Projects). Without
   this, cross-device sync for custom modules does not actually move data
   yet, even though the client-side plumbing is in place.
3. **Built-in module adapters.** This phase added a *parallel* system for
   user-created modules; it does not yet let a user rename/delete/re-icon one
   of the 27 *existing* built-in modules (Habits, Finance, etc.) beyond what
   `navConfig.ts` already supported (hide/reorder/pin/rename label). Full
   parity — e.g. genuinely deleting "DSA Tracker" the way a custom module can
   be deleted — needs an adapter layer per `MODULE_CUSTOMIZATION_MATRIX.md`'s
   gap list, which is a larger, separate effort.
4. **More view types.** Only Table and Card are implemented. Kanban,
   Calendar, Timeline, and a real Analytics/chart builder (spec §10/§11) are
   designed-for in the `ModuleViewType`/`ModuleWidgetConfig` shapes but not
   yet rendered.
5. **Drag-and-drop reordering.** Fields and dashboard widgets currently
   reorder via up/down buttons (works on both mouse and touch), not drag
   handles.
6. **Personalized onboarding rewrite** (spec §13) — not started. New guest/
   account onboarding still uses the existing flow.
7. **Mobile three-dot parity.** `MobileNav` renders custom sections/modules
   and the Create buttons, but not yet the context menu — managing hide/
   archive/delete for a custom module currently requires desktop or Settings.
8. **Automated test suite** (spec §18's 30-point list) — not written. All
   verification in this phase was live, manual browser testing in the
   interactive demo session (screenshots taken, confirmed, documented above)
   plus `tsc --noEmit` on both client and server. No Playwright/unit tests
   were added for the new engine.

## Verified in this phase (how, not just "it should work")

Live browser testing via the running dev server (`npm run dev`, demo
session): created a module from the exact "guitar in 90 days" spec example →
confirmed generated fields/widgets → created it → confirmed it appeared in
the sidebar and could be opened → added a record → confirmed it rendered in
both table and card view → confirmed the dashboard widget showed real
computed numbers → deleted the module → confirmed it disappeared from the
sidebar and appeared in Settings → Trash with the correct record count →
restored it → confirmed it reappeared. Created a custom section ("Creative
Work", the spec's own example) → confirmed it rendered as its own sidebar
group. `tsc --noEmit` clean on both client and server after every round of
changes, including after the two context-menu bugs above were found and
fixed.

**Not verified**: cross-device sync (server side doesn't exist yet, see
above), mobile-viewport interaction with the new UI specifically (desktop
tested only this phase — the existing app's general mobile-responsiveness
work from the prior session still applies to these new components since they
reuse the same `Modal`/`Card`/`Button` primitives, but the new screens
themselves haven't been phone-width-tested), and the 30-point formal test
matrix from spec §18.

## Deployment readiness

Not deployment-ready as a complete feature yet — the server-side migration
is prepared but intentionally not applied, and sync handlers don't exist. The
client-side feature is fully functional today for guest/local users (works
right now in the running dev server) and will start synchronizing across
devices once phases 1–2 above land.
