import type { Locator, Page, Response } from '@playwright/test'
import { expect } from '@playwright/test'

/** Generates a unique, obviously-fake test account email so cleanup can find
 *  every row this test run created with one query (`email LIKE '%@playwright-test.invalid'`). */
export function uniqueEmail(tag: string): string {
  return `pw-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@playwright-test.invalid`
}

/**
 * Tracks HTTP 429s per page so a rate-limit issue surfaces immediately as a clear,
 * specific error instead of however the UI happens to react to a failed request
 * (commonly a "Sync now" button that just never re-enables, indistinguishable at a
 * glance from a genuine hang until someone manually pulls a trace — exactly what made
 * this slow to diagnose the first time). Call `watchFor429s(page)` once right after
 * creating a page; `assertNo429s(page)` anywhere a failure is ambiguous.
 */
const rateLimitHits = new WeakMap<Page, { count: number; sample: string }>()

export function watchFor429s(page: Page) {
  page.on('response', (res: Response) => {
    if (res.status() !== 429) return
    const existing = rateLimitHits.get(page)
    rateLimitHits.set(page, { count: (existing?.count ?? 0) + 1, sample: res.url() })
  })
}

function assertNo429s(page: Page, context: string) {
  const hit = rateLimitHits.get(page)
  if (!hit) return
  throw new Error(
    `${context}: hit HTTP 429 (Too Many Requests) ${hit.count} time(s) (e.g. ${hit.sample}) — ` +
      `this is the server's rate limiter, not a hang. If running the combined suite locally, ` +
      `set THROTTLE_LIMIT_TEST (with NODE_ENV=test) on the local test backend — see app.module.ts.`,
  )
}

/** The onboarding gate (`OnboardingGate`/`RootRedirect`) redirects to /onboarding
 *  whenever the CURRENT local profile's `onboardingComplete` is false — true both for a
 *  brand-new guest profile AND for a freshly-registered/logged-in account on a device
 *  that's never completed it locally (onboarding completion isn't synced yet — see
 *  SYNC_COVERAGE.md). `/settings` itself sits behind this gate, so this must be called
 *  before AND after authenticating, on every fresh browser context. Tolerant of either
 *  outcome (onboarding shown or not) and of backend latency on the auth call itself. */
async function passOnboardingIfShown(page: Page) {
  const skip = page.getByText('Skip for now')
  const shown = await skip
    .waitFor({ state: 'visible', timeout: 20_000 })
    .then(() => true)
    .catch(() => false)
  if (shown) {
    await skip.click()
    await expect(page).toHaveURL(/\/today$/, { timeout: 15_000 })
  }
}

/**
 * "Skip for now" during onboarding still seeds 5 default habits (see
 * `OnboardingPage.tsx`'s `finish()`) — so EVERY guest profile in these tests has local
 * data by the time it registers/logs in, which means `handleAuthSuccess` always finds
 * `summarizeGuestData(...).hasData === true` and shows the "Import your local data?"
 * migration modal INSTEAD of completing the auth flow directly. Skipping it here (we
 * don't care about the placeholder default habits in these sync tests) is what actually
 * reaches `ensureLocalProfileForAccount`/`setAuthenticated` — without this, the dialog
 * closing is NOT a reliable "authenticated" signal by itself. */
async function passMigrationModalIfShown(page: Page) {
  const dialog = page.getByRole('dialog', { name: 'Import your local data?' })
  const shown = await dialog
    .waitFor({ state: 'visible', timeout: 15_000 })
    .then(() => true)
    .catch(() => false)
  if (shown) {
    await dialog.getByRole('button', { name: 'Skip' }).click()
    await expect(dialog).toBeHidden({ timeout: 10_000 })
  }
}

/** Route path -> the exact accessible name of its sidebar/drawer nav link (see
 *  navConfig.ts) — used by `goToRouteInApp` below. */
const NAV_LABEL_FOR_ROUTE: Record<string, string> = {
  '/today': 'Today',
  '/tasks': 'Tasks',
  '/habits': 'Habits',
  '/goals': 'Goals',
  '/projects': 'Projects',
  '/settings': 'Settings',
}

/**
 * Navigates to `path` via the sidebar's (or, on mobile, the drawer's) client-side
 * route link (react-router `NavLink`), never `page.goto()`. This matters any time a
 * background sync cycle may already be running (Bootstrap's post-auth effect, or a
 * prior `syncNow()` — see SYNC_ARCHITECTURE.md): `page.goto()` performs a real browser
 * navigation that tears down the whole JS realm — including the in-memory access token
 * and the single-flight refresh mutex in `client.ts` — silently killing any in-flight
 * cycle and, worse, racing the next page load's own fresh `/auth/refresh` call against
 * the server's single-use rotating refresh-token cookie. Confirmed via a Playwright
 * trace: every one of these helpers originally called `page.goto()` on every
 * invocation, so a test doing `createHabit` -> `expectHabitVisible` -> `syncNow` fired
 * three hard reloads within ~3 seconds, each its own independent refresh attempt; one
 * attempt's response got lost after the server had already rotated the token, which
 * permanently 401'd every later refresh for that session (the proximate cause of the
 * "Sync now" button hanging for the full 180s timeout in Scenario 2). A real user
 * clicking a sidebar link never has this problem; only a hard reload does. No-ops if
 * already on `path`. */
export async function goToRouteInApp(page: Page, path: string) {
  const linkName = NAV_LABEL_FOR_ROUTE[path]
  if (!linkName) throw new Error(`goToRouteInApp: no nav label registered for ${path}`)

  // .first(): on mobile, AppLayout's always-visible bottom tab bar (Today/Tasks/
  // Habits/Garden — see MOBILE_TABS) duplicates some of these as a second, separate
  // link with the same accessible name. Without this, a route that's on the bottom
  // bar AND the slide-out drawer happens to be open (or still mid-close-animation)
  // resolves to two elements — a strict-mode violation that `.isVisible().catch(() =>
  // false)` below silently swallows as "not visible," so the loop never takes the
  // click branch and just re-clicks "Open navigation" forever (confirmed via trace:
  // stuck on /goals trying to reach /today, screenshotted with the drawer open and a
  // perfectly clickable "Today" link visible in it). `.first()` also means a bottom-
  // tab route no longer needs the drawer opened at all.
  const routeLink = page.getByRole('link', { name: linkName, exact: true }).first()
  const openNav = page.getByRole('button', { name: 'Open navigation' })
  const skipOnboarding = page.getByText('Skip for now')
  const routeRe = new RegExp(`${path}$`)

  // Bounded retry rather than a single check: onboarding can legitimately still be
  // showing a beat longer under elevated backend latency (its own skip click triggers
  // another auth-adjacent round trip) — nothing in the app shell (sidebar, mobile
  // drawer toggle) exists on the /onboarding route, so blindly waiting on either hangs
  // forever.
  for (let attempt = 0; attempt < 10; attempt++) {
    if (routeRe.test(page.url())) return

    if (await skipOnboarding.isVisible().catch(() => false)) {
      await skipOnboarding.click()
      await expect(page).toHaveURL(/\/today$/, { timeout: 15_000 }).catch(() => {})
      continue
    }

    // On the mobile viewport (Device B uses devices['Pixel 5']), the sidebar is
    // replaced by a slide-out drawer (see MobileNav.tsx) that only renders its links
    // once opened via the Topbar's "Open navigation" button.
    if (await routeLink.isVisible().catch(() => false)) {
      await routeLink.click()
      await expect(page).toHaveURL(routeRe, { timeout: 15_000 }).catch(() => {})
      continue
    }

    if (await openNav.isVisible().catch(() => false)) {
      // On mobile, the drawer we just closed (a prior call's routeLink click, above)
      // is still playing its exit animation (see MobileNav.tsx's AnimatePresence) —
      // its fullscreen backdrop stays in the DOM, covering this exact button, for a
      // few hundred ms after React's `open` state already flipped to false. Clicking
      // through an un-actionable target with no timeout here waited on Playwright's
      // default (unbounded for this suite) actionability retry until the whole test
      // timed out. Bound it and fall through to the loop's own backoff instead, which
      // gives the animation time to finish before the next attempt.
      await openNav.click({ timeout: 5_000 }).catch(() => {})
      continue
    }

    // Nothing recognizable yet (still loading, or the app shell hasn't mounted) —
    // give it a beat and re-check rather than racing a locator that doesn't exist yet.
    await page.waitForTimeout(1_000)
  }

  await expect(page).toHaveURL(routeRe, { timeout: 15_000 })
}

/**
 * Clicks the auth modal's submit button and waits for the dialog to close (the app's
 * own signal that the API call actually succeeded — see `handleAuthSuccess`), retrying
 * on a transient client-side timeout.
 *
 * Why this is needed: this sandbox has no Docker/local Postgres, so these tests run a
 * local NestJS server against the real production Neon database (see
 * SYNC_TEST_REPORT.md) — register/login normally finish in ~3-4s, but the app's own
 * client-side timeout for a non-idempotent call like register/login is a fixed 20s with
 * NO automatic retry (by design — see `client/src/lib/api/client.ts`: only `idempotent`
 * requests get retried, and blindly retrying a non-idempotent register/login is
 * correctly avoided there). Under this sandbox's observed connection-pool pressure, a
 * single attempt occasionally exceeds that 20s budget and the request aborts
 * client-side (shows an error, dialog stays open) EVEN THOUGH the server-side write
 * actually completed — confirmed by reproducing "An account with this email already
 * exists" on a same-email retry immediately after an apparently-failed register.
 * So: on a register retry that reports "already exists", the account is real — fall
 * back to logging in with the same credentials instead of hammering register again. */
async function submitAuthModal(
  page: Page,
  dialog: Locator,
  mode: 'register' | 'login',
  email: string,
  password: string,
  attempts = 3,
) {
  for (let i = 0; i < attempts; i++) {
    const buttonName = mode === 'register' ? 'Create account' : 'Log in'
    await dialog.getByRole('button', { name: buttonName }).click()
    const closed = await dialog
      .waitFor({ state: 'hidden', timeout: 30_000 })
      .then(() => true)
      .catch(() => false)
    if (closed) return

    if (mode === 'register' && (await dialog.getByText('already exists').isVisible().catch(() => false))) {
      // The first attempt's write actually landed server-side despite the client timing
      // out — switch to logging in with the same credentials instead of retrying register.
      await dialog.getByText('Already have an account? Log in').click()
      const loginDialog = page.getByRole('dialog', { name: 'Log in' })
      await loginDialog.locator('input[type="email"]').fill(email)
      await loginDialog.locator('input[type="password"]').fill(password)
      // Recurse with a FRESH attempts budget rather than `continue`-ing the same loop:
      // under real connection-pool pressure, discovering "already exists" can itself
      // take more than one register attempt (confirmed live: a transient 500, then a
      // client-side timeout, before the third and FINAL attempt finally surfaced the
      // real 409 conflict) — by which point `continue` had already consumed the loop's
      // last iteration just to detect the conflict, so it exited having never once
      // attempted the login submit at all. No request, no error, no closed dialog —
      // the caller's later "are we authenticated" check simply failed instead.
      return submitAuthModal(page, loginDialog, 'login', email, password, attempts)
    }
    if (i === attempts - 1) {
      throw new Error(`Auth modal never closed after ${attempts} attempts (last mode: ${currentMode}) — see error text on page for the underlying failure.`)
    }
    // Still open for some other (likely transient) reason — give the backend a beat.
    await page.waitForTimeout(2_000)
  }
}

/** Registers a brand-new account from a fresh (guest) browser context and gets past
 *  onboarding. Leaves the page on /settings, authenticated.
 *
 *  Note: the app's <Label>/<Input> components are siblings with no `for`/`id` link
 *  (see client/src/components/ui/Field.tsx), so `getByLabel` can't find these fields —
 *  using `input[type=...]` (stable, real attributes) and field order instead. */
export async function registerNewAccount(page: Page, email: string, password: string, name: string) {
  watchFor429s(page)
  await page.goto('/')
  await passOnboardingIfShown(page) // the guest profile's own onboarding, if shown
  await page.goto('/settings')
  await page.getByText('Log in or create account').click()
  await page.getByText("Don't have an account? Create one").click()
  const dialog = page.getByRole('dialog', { name: 'Create account' })
  await dialog.locator('input[type="email"]').fill(email)
  await dialog.locator('input[type="password"]').fill(password)
  // Name is the only remaining field — the first input that isn't email/password.
  await dialog.locator('input').first().fill(name)
  await submitAuthModal(page, dialog, 'register', email, password)
  // The guest's onboarding-skip seeded 5 default habits, so this always shows next —
  // skipping it is what actually reaches `setAuthenticated` (see the doc comment).
  await passMigrationModalIfShown(page)
  // The newly-created account's own onboardingComplete is false, so the gate may
  // immediately redirect away from /settings — handle that, then confirm we're
  // actually authenticated. Must be a client-side nav (see goToSettingsInApp) since
  // the auth success that just happened kicked off a background sync cycle.
  await passOnboardingIfShown(page)
  await goToRouteInApp(page, '/settings')
  await expect(page.getByText(email)).toBeVisible({ timeout: 20_000 })
}

/** Logs into an existing account from a fresh (guest) browser context — e.g. "Device B"
 *  authenticating as the same user Device A just registered. Gets past onboarding (the
 *  local onboarding flag is per-device/per-IndexedDB, not synced — see SYNC_COVERAGE.md). */
export async function loginExistingAccount(page: Page, email: string, password: string) {
  watchFor429s(page)
  await page.goto('/')
  await passOnboardingIfShown(page)
  await page.goto('/settings')
  await page.getByText('Log in or create account').click()
  const dialog = page.getByRole('dialog', { name: 'Log in' })
  await dialog.locator('input[type="email"]').fill(email)
  await dialog.locator('input[type="password"]').fill(password)
  await submitAuthModal(page, dialog, 'login', email, password)
  await passMigrationModalIfShown(page)
  await passOnboardingIfShown(page)
  await goToRouteInApp(page, '/settings')
  await expect(page.getByText(email)).toBeVisible({ timeout: 20_000 })
}

/** Clicks "Sync now" on Settings and waits for the cycle to actually finish (the button
 *  re-enables / status leaves "Syncing…") — a real UI-driven sync, not a bypass.
 *
 *  Timeout is generous (180s): this sandbox has no local Postgres, so every sync cycle
 *  round-trips to the real production Neon database (observed 5-10s per request even
 *  for a single register/login — see SYNC_TEST_REPORT.md), and a first-time bootstrap
 *  fans out across every synced entity type (18 as of Batch C, growing with each later
 *  batch — see syncEngine.ts's BOOTSTRAP_CONCURRENCY) before its first push/pull. Even
 *  with bounded concurrency, ceil(types / concurrency) request rounds at this
 *  environment's latency add up — 90s turned out to be too tight once the type count
 *  roughly doubled from where it was when that number was picked; sized up again with
 *  room for the remaining modules rather than re-tuning after every batch. */
export async function syncNow(page: Page) {
  await goToRouteInApp(page, '/settings')
  const button = page.getByRole('button', { name: 'Sync now' })
  await button.click()
  // The button is disabled for the duration of the cycle (see AccountSection's `syncing`
  // state) — waiting for it to re-enable is a real condition, not an arbitrary sleep.
  // Polled in short slices (rather than one 180s `expect`) so a rate-limit hit — which
  // otherwise looks identical to a hang until someone pulls a trace — surfaces as soon
  // as it's detected instead of only after the full timeout.
  const deadline = Date.now() + 180_000
  while (Date.now() < deadline) {
    assertNo429s(page, 'syncNow')
    const enabled = await button.isEnabled().catch(() => false)
    if (enabled) return
    await page.waitForTimeout(1_000)
  }
  assertNo429s(page, 'syncNow')
  await expect(button).toBeEnabled({ timeout: 1_000 }) // re-raises the real Playwright error/diff
}

async function readXpOnce(page: Page): Promise<number> {
  await goToRouteInApp(page, '/today')
  // Anchored to the WHOLE element text ("60 XP", nothing else) rather than a bare
  // substring match — "All daily habits complete! +50 XP" (the bonus toast) and any
  // "XP earned" label also satisfy a loose /\d+ XP/ substring, and `.first()` can land
  // on whichever happens to match first in DOM order. The canonical total renders as
  // exactly "{user.xp} XP" in both TodayPage.tsx and the desktop Sidebar.
  const text = await page.getByText(/^\d+ XP$/).first().textContent()
  const match = text?.match(/^(\d+) XP$/)
  return match ? Number(match[1]) : NaN
}

/**
 * Reads the displayed total XP, waiting for it to settle rather than trusting the very
 * first read. A single habit/goal completion can chain multiple async XP awards (e.g.
 * `toggleHabitCompletion` applies the per-habit award AND, same call, a "complete all
 * daily habits" bonus — see habitActions.ts's `maybeAwardAllHabitsBonus`) that land as
 * separate Dexie writes a beat apart; `click()` only waits for the DOM event to
 * dispatch, not for the async handler chain behind it to finish. Reading too early
 * captured only the first award and asserted against it, when the real post-settle
 * total (confirmed correct server-side via a cross-device sync) included both —
 * confirmed live: a habit's lone completion read back 10 immediately after toggling,
 * then 60 moments later once the bonus landed. Returns once two consecutive reads
 * agree, or the last read value if it never stabilizes within the timeout. */
export async function xpValue(page: Page, timeoutMs = 10_000): Promise<number> {
  const deadline = Date.now() + timeoutMs
  let previous = await readXpOnce(page)
  while (Date.now() < deadline) {
    await page.waitForTimeout(400)
    const current = await readXpOnce(page)
    if (current === previous) return current
    previous = current
  }
  return previous
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export async function createHabit(page: Page, name: string) {
  await goToRouteInApp(page, '/habits')
  await page.getByRole('button', { name: 'New habit' }).click()
  const dialog = page.getByRole('dialog', { name: 'New habit' })
  await dialog.locator('input').first().fill(name)
  await dialog.getByRole('button', { name: 'Plant habit' }).click()
  await expect(dialog).toBeHidden()
}

function habitCard(page: Page, name: string) {
  return page.locator('div.rounded-2xl.flex.flex-col', { hasText: name })
}

export async function expectHabitVisible(page: Page, name: string, timeout = 20_000) {
  await goToRouteInApp(page, '/habits')
  await expect(habitCard(page, name)).toBeVisible({ timeout })
}

export async function toggleHabit(page: Page, name: string) {
  await goToRouteInApp(page, '/habits')
  const card = habitCard(page, name)
  await expect(card).toBeVisible()
  const toggleBtn = card.getByRole('button', { name: 'Toggle complete' })
  const styleBefore = await toggleBtn.getAttribute('style')
  await toggleBtn.click()
  // The click dispatches the event but doesn't wait for the resulting optimistic local
  // write + re-render to land — `isHabitDone` right after this call used to read a
  // plain (non-retrying) attribute and could catch the pre-toggle style. Wait for the
  // inline style to actually change before returning.
  await expect(toggleBtn).not.toHaveAttribute('style', styleBefore ?? '')
}

export async function isHabitDone(page: Page, name: string): Promise<boolean> {
  await goToRouteInApp(page, '/habits')
  const card = habitCard(page, name)
  await expect(card).toBeVisible()
  const style = await card.getByRole('button', { name: 'Toggle complete' }).getAttribute('style')
  // Done state sets the toggle's background to the habit color (not the neutral hover color).
  return !!style && !style.includes('var(--color-hover)')
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------

export async function createTask(page: Page, title: string) {
  await goToRouteInApp(page, '/tasks')
  await page.getByRole('button', { name: 'New task' }).click()
  const dialog = page.getByRole('dialog', { name: 'New task' })
  await dialog.locator('input').first().fill(title)
  await dialog.getByRole('button', { name: 'Add task' }).click()
  await expect(dialog).toBeHidden()
}

function taskRow(page: Page, title: string) {
  return page.locator('div.rounded-2xl.flex.items-center', { hasText: title })
}

export async function expectTaskVisible(page: Page, title: string, opts: { filter?: 'today' | 'completed'; timeout?: number } = {}) {
  await goToRouteInApp(page, '/tasks')
  if (opts.filter) await page.getByRole('button', { name: opts.filter, exact: true }).click()
  await expect(taskRow(page, title)).toBeVisible({ timeout: opts.timeout ?? 20_000 })
}

export async function toggleTask(page: Page, title: string) {
  await goToRouteInApp(page, '/tasks')
  await page.getByRole('button', { name: 'today', exact: true }).click()
  const row = taskRow(page, title)
  await expect(row).toBeVisible()
  await row.locator('button').first().click()
}

export async function editTaskTitle(page: Page, oldTitle: string, newTitle: string) {
  await goToRouteInApp(page, '/tasks')
  const row = taskRow(page, oldTitle)
  await expect(row).toBeVisible()
  await row.getByText(oldTitle).click()
  const dialog = page.getByRole('dialog', { name: 'Edit task' })
  const titleInput = dialog.locator('input').first()
  await titleInput.fill(newTitle)
  await dialog.getByRole('button', { name: 'Save changes' }).click()
  await expect(dialog).toBeHidden()
}

export async function deleteTask(page: Page, title: string) {
  await goToRouteInApp(page, '/tasks')
  const row = taskRow(page, title)
  await expect(row).toBeVisible()
  await row.locator('button').last().click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
}

export async function expectTaskAbsent(page: Page, title: string, timeout = 20_000) {
  await goToRouteInApp(page, '/tasks')
  await expect(taskRow(page, title)).toBeHidden({ timeout })
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

export async function createGoal(page: Page, title: string, targetValue = 1, unit = 'done') {
  await goToRouteInApp(page, '/goals')
  await page.getByRole('button', { name: 'New goal' }).click()
  const dialog = page.getByRole('dialog', { name: 'New goal' })
  await dialog.locator('input').first().fill(title)
  await dialog.locator('input[type="number"]').fill(String(targetValue))
  await dialog.locator('input[placeholder="%, pages, kg..."]').fill(unit)
  await dialog.getByRole('button', { name: 'Create goal' }).click()
  await expect(dialog).toBeHidden()
}

function goalCard(page: Page, title: string) {
  return page.locator('div.rounded-2xl', { hasText: title }).filter({ has: page.getByRole('button', { name: '+1' }) })
}

export async function expectGoalVisible(page: Page, title: string, timeout = 20_000) {
  await goToRouteInApp(page, '/goals')
  await expect(goalCard(page, title)).toBeVisible({ timeout })
}

export async function bumpGoal(page: Page, title: string, delta: 1 | -1) {
  await goToRouteInApp(page, '/goals')
  const card = goalCard(page, title)
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: delta === 1 ? '+1' : '-1' }).click()
}

export async function goalProgressText(page: Page, title: string): Promise<string> {
  await goToRouteInApp(page, '/goals')
  const card = goalCard(page, title)
  await expect(card).toBeVisible()
  return (await card.locator('p', { hasText: '/' }).first().textContent()) ?? ''
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function createProject(page: Page, title: string) {
  await goToRouteInApp(page, '/projects')
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog', { name: 'New project' })
  await dialog.locator('input').first().fill(title)
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(dialog).toBeHidden()
}

export async function expectProjectVisible(page: Page, title: string, timeout = 20_000) {
  await goToRouteInApp(page, '/projects')
  await expect(page.getByText(title, { exact: true })).toBeVisible({ timeout })
}

export async function setProjectStatus(page: Page, title: string, status: 'planning' | 'in-progress' | 'review' | 'done') {
  await goToRouteInApp(page, '/projects')
  await page.getByText(title, { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: title })
  await dialog.getByRole('button', { name: new RegExp(status.replace('-', ' '), 'i') }).click()
  await page.keyboard.press('Escape')
}

export async function deleteProject(page: Page, title: string) {
  await goToRouteInApp(page, '/projects')
  await page.getByText(title, { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: title })
  await dialog.getByText('Delete project').click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
}

export async function expectProjectAbsent(page: Page, title: string, timeout = 20_000) {
  await goToRouteInApp(page, '/projects')
  await expect(page.getByText(title, { exact: true })).toBeHidden({ timeout })
}
