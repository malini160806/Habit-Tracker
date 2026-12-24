import type { Locator, Page } from '@playwright/test'
import { expect } from '@playwright/test'

/** Generates a unique, obviously-fake test account email so cleanup can find
 *  every row this test run created with one query (`email LIKE '%@playwright-test.invalid'`). */
export function uniqueEmail(tag: string): string {
  return `pw-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@playwright-test.invalid`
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

/**
 * Navigates to /settings via the sidebar's client-side route link (react-router
 * `NavLink`), not `page.goto()`. This matters right after an auth success: logging in
 * or registering triggers a background sync cycle (Bootstrap's post-auth effect — see
 * SYNC_ARCHITECTURE.md), and `page.goto()` performs a real browser navigation that
 * tears down the whole JS realm, silently killing that cycle mid-flight before it can
 * even make its first network call (confirmed live: the cycle's very first log line
 * fires, then nothing — no error, no further requests, because there's no page left to
 * run the rest of the async function). A real user clicking a sidebar link never has
 * this problem; only a hard reload does. No-ops if already on /settings. */
async function goToSettingsInApp(page: Page) {
  const settingsLink = page.getByRole('link', { name: 'Settings', exact: true })
  const openNav = page.getByRole('button', { name: 'Open navigation' })
  const skipOnboarding = page.getByText('Skip for now')

  // Bounded retry rather than a single check: the caller already passed through
  // passOnboardingIfShown, but onboarding can legitimately still be showing a beat
  // longer under elevated backend latency (its own skip click triggers another auth-
  // adjacent round trip) — nothing in the app shell (sidebar, mobile drawer toggle)
  // exists on the /onboarding route, so blindly waiting on either hangs forever.
  for (let attempt = 0; attempt < 10; attempt++) {
    if (/\/settings$/.test(page.url())) return

    if (await skipOnboarding.isVisible().catch(() => false)) {
      await skipOnboarding.click()
      await expect(page).toHaveURL(/\/today$/, { timeout: 15_000 }).catch(() => {})
      continue
    }

    // On the mobile viewport (Device B uses devices['Pixel 5']), the sidebar is
    // replaced by a slide-out drawer (see MobileNav.tsx) that only renders its links
    // once opened via the Topbar's "Open navigation" button.
    if (await settingsLink.isVisible().catch(() => false)) {
      await settingsLink.click()
      await expect(page).toHaveURL(/\/settings$/, { timeout: 15_000 }).catch(() => {})
      continue
    }

    if (await openNav.isVisible().catch(() => false)) {
      await openNav.click()
      continue
    }

    // Nothing recognizable yet (still loading, or the app shell hasn't mounted) —
    // give it a beat and re-check rather than racing a locator that doesn't exist yet.
    await page.waitForTimeout(1_000)
  }

  await expect(page).toHaveURL(/\/settings$/, { timeout: 15_000 })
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
  let currentMode = mode
  for (let i = 0; i < attempts; i++) {
    const buttonName = currentMode === 'register' ? 'Create account' : 'Log in'
    await dialog.getByRole('button', { name: buttonName }).click()
    const closed = await dialog
      .waitFor({ state: 'hidden', timeout: 30_000 })
      .then(() => true)
      .catch(() => false)
    if (closed) return

    if (currentMode === 'register' && (await dialog.getByText('already exists').isVisible().catch(() => false))) {
      // The first attempt's write actually landed server-side despite the client timing
      // out — switch to logging in with the same credentials instead of retrying register.
      await dialog.getByText('Already have an account? Log in').click()
      await dialog.locator('input[type="email"]').fill(email)
      await dialog.locator('input[type="password"]').fill(password)
      currentMode = 'login'
      continue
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
  await goToSettingsInApp(page)
  await expect(page.getByText(email)).toBeVisible({ timeout: 20_000 })
}

/** Logs into an existing account from a fresh (guest) browser context — e.g. "Device B"
 *  authenticating as the same user Device A just registered. Gets past onboarding (the
 *  local onboarding flag is per-device/per-IndexedDB, not synced — see SYNC_COVERAGE.md). */
export async function loginExistingAccount(page: Page, email: string, password: string) {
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
  await goToSettingsInApp(page)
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
  await page.goto('/settings')
  const button = page.getByRole('button', { name: 'Sync now' })
  await button.click()
  // The button is disabled for the duration of the cycle (see AccountSection's `syncing`
  // state) — waiting for it to re-enable is a real condition, not an arbitrary sleep.
  await expect(button).toBeEnabled({ timeout: 180_000 })
}

export async function xpValue(page: Page): Promise<number> {
  await page.goto('/today')
  const text = await page.getByText(/\d+ XP/).first().textContent()
  const match = text?.match(/(\d+) XP/)
  return match ? Number(match[1]) : NaN
}

// ---------------------------------------------------------------------------
// Habits
// ---------------------------------------------------------------------------

export async function createHabit(page: Page, name: string) {
  await page.goto('/habits')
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
  await page.goto('/habits')
  await expect(habitCard(page, name)).toBeVisible({ timeout })
}

export async function toggleHabit(page: Page, name: string) {
  await page.goto('/habits')
  const card = habitCard(page, name)
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: 'Toggle complete' }).click()
}

export async function isHabitDone(page: Page, name: string): Promise<boolean> {
  await page.goto('/habits')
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
  await page.goto('/tasks')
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
  await page.goto('/tasks')
  if (opts.filter) await page.getByRole('button', { name: opts.filter, exact: true }).click()
  await expect(taskRow(page, title)).toBeVisible({ timeout: opts.timeout ?? 20_000 })
}

export async function toggleTask(page: Page, title: string) {
  await page.goto('/tasks')
  await page.getByRole('button', { name: 'today', exact: true }).click()
  const row = taskRow(page, title)
  await expect(row).toBeVisible()
  await row.locator('button').first().click()
}

export async function editTaskTitle(page: Page, oldTitle: string, newTitle: string) {
  await page.goto('/tasks')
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
  await page.goto('/tasks')
  const row = taskRow(page, title)
  await expect(row).toBeVisible()
  await row.locator('button').last().click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
}

export async function expectTaskAbsent(page: Page, title: string, timeout = 20_000) {
  await page.goto('/tasks')
  await expect(taskRow(page, title)).toBeHidden({ timeout })
}

// ---------------------------------------------------------------------------
// Goals
// ---------------------------------------------------------------------------

export async function createGoal(page: Page, title: string, targetValue = 1, unit = 'done') {
  await page.goto('/goals')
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
  await page.goto('/goals')
  await expect(goalCard(page, title)).toBeVisible({ timeout })
}

export async function bumpGoal(page: Page, title: string, delta: 1 | -1) {
  await page.goto('/goals')
  const card = goalCard(page, title)
  await expect(card).toBeVisible()
  await card.getByRole('button', { name: delta === 1 ? '+1' : '-1' }).click()
}

export async function goalProgressText(page: Page, title: string): Promise<string> {
  await page.goto('/goals')
  const card = goalCard(page, title)
  await expect(card).toBeVisible()
  return (await card.locator('p', { hasText: '/' }).first().textContent()) ?? ''
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function createProject(page: Page, title: string) {
  await page.goto('/projects')
  await page.getByRole('button', { name: 'New project' }).click()
  const dialog = page.getByRole('dialog', { name: 'New project' })
  await dialog.locator('input').first().fill(title)
  await dialog.getByRole('button', { name: 'Create' }).click()
  await expect(dialog).toBeHidden()
}

export async function expectProjectVisible(page: Page, title: string, timeout = 20_000) {
  await page.goto('/projects')
  await expect(page.getByText(title, { exact: true })).toBeVisible({ timeout })
}

export async function setProjectStatus(page: Page, title: string, status: 'planning' | 'in-progress' | 'review' | 'done') {
  await page.goto('/projects')
  await page.getByText(title, { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: title })
  await dialog.getByRole('button', { name: new RegExp(status.replace('-', ' '), 'i') }).click()
  await page.keyboard.press('Escape')
}

export async function deleteProject(page: Page, title: string) {
  await page.goto('/projects')
  await page.getByText(title, { exact: true }).click()
  const dialog = page.getByRole('dialog', { name: title })
  await dialog.getByText('Delete project').click()
  await page.getByRole('button', { name: 'Delete', exact: true }).click()
}

export async function expectProjectAbsent(page: Page, title: string, timeout = 20_000) {
  await page.goto('/projects')
  await expect(page.getByText(title, { exact: true })).toBeHidden({ timeout })
}
