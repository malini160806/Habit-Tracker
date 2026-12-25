import { test, expect, devices } from '@playwright/test'
import {
  uniqueEmail, registerNewAccount, loginExistingAccount, syncNow, xpValue, goToRouteInApp,
  createHabit, expectHabitVisible, toggleHabit, isHabitDone,
  createTask, expectTaskVisible, toggleTask, editTaskTitle, deleteTask, expectTaskAbsent,
  createGoal, expectGoalVisible, bumpGoal, goalProgressText,
  createProject, expectProjectVisible, setProjectStatus, deleteProject, expectProjectAbsent,
} from './support/sync-helpers'

/**
 * Real cross-device synchronization tests — two independent Playwright browser
 * CONTEXTS (Device A: default desktop viewport, Device B: a mobile device profile),
 * each with its own cookies/localStorage/IndexedDB (Playwright contexts are isolated
 * by default — no shared storage between them), authenticated as the SAME account.
 *
 * Runs against a local NestJS server (http://localhost:3000, see client/.env) pointed
 * at the production Neon database — this sandbox has no Docker/local Postgres and no
 * Neon branch credentials, so a fully separate "test database" isn't available (see
 * PROGRESS.md/SYNC_TEST_REPORT.md for the same honestly-documented limitation). Every
 * test registers its own uniquely-generated @playwright-test.invalid account, so this
 * never touches real user data; accounts are deleted after the run (see
 * scripts/cleanup-playwright-test-users.mjs).
 *
 * All waits are condition-based (Playwright's auto-retrying `expect(...).toBeVisible()`
 * etc., or an explicit UI state like the "Sync now" button re-enabling) — no arbitrary
 * sleeps. Every assertion reads from the real rendered UI, never Dexie/the API directly.
 */

test.describe('Phase 8 — real cross-device sync', () => {
  test('Scenario 1 — registration on Device A, login on Device B, same account, session restore', async ({ browser }) => {
    const email = uniqueEmail('s1')
    const password = 'TestPass123!'

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')
    await expect(pageA.getByText(email)).toBeVisible()

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)
    await expect(pageB.getByText(email)).toBeVisible()

    // Session restoration: reload Device A and confirm it's still authenticated
    // (silent refresh via the httpOnly cookie, not a re-login).
    await pageA.goto('/settings')
    await pageA.reload()
    await expect(pageA.getByText(email)).toBeVisible({ timeout: 15_000 })

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 2 — habit created on Device A appears on Device B after sync, no duplicates', async ({ browser }) => {
    const email = uniqueEmail('s2')
    const password = 'TestPass123!'
    const habitName = `Read 20 pages ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    await createHabit(pageA, habitName)
    await expectHabitVisible(pageA, habitName)

    await syncNow(pageA)
    await syncNow(pageB)
    await expectHabitVisible(pageB, habitName)

    // No duplicates on either device.
    await goToRouteInApp(pageA, '/habits')
    await expect(pageA.getByText(habitName, { exact: true })).toHaveCount(1)
    await goToRouteInApp(pageB, '/habits')
    await expect(pageB.getByText(habitName, { exact: true })).toHaveCount(1)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 3 — habit completed on Device B appears on Device A, XP matches, no duplicate XP', async ({ browser }) => {
    const email = uniqueEmail('s3')
    const password = 'TestPass123!'
    const habitName = `Drink water ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    await createHabit(pageA, habitName)
    await syncNow(pageA)
    await syncNow(pageB)
    await expectHabitVisible(pageB, habitName)

    // Complete it on Device B.
    await toggleHabit(pageB, habitName)
    expect(await isHabitDone(pageB, habitName)).toBe(true)

    // XP is server-authoritative (see SYNC_ARCHITECTURE.md) — the client's own
    // optimistic local bookkeeping is a best-effort preview that gets corrected by the
    // server's recomputed total on the very next sync. It can legitimately diverge
    // beforehand: this device's local view of "all daily habits" includes any
    // habits that only ever existed locally (e.g. the 5 seeded by onboarding's "Skip
    // for now" and deliberately never migrated into this account — see
    // MigrationModal's "Skip" path), while the server only knows about habits that
    // were actually pushed. Reading XP before this device's own sync would snapshot
    // that transient, not-yet-corrected local total — snapshot after, once it's
    // authoritative, same as every other device's read.
    await syncNow(pageB)
    const xpAfterB = await xpValue(pageB)
    expect(xpAfterB).toBeGreaterThan(0)

    // Sync Device A and verify it sees the completion + matching XP.
    await syncNow(pageA)
    expect(await isHabitDone(pageA, habitName)).toBe(true)
    expect(await xpValue(pageA)).toBe(xpAfterB)

    // A further sync on either device must NOT re-award XP for the same completion.
    await syncNow(pageA)
    await syncNow(pageB)
    expect(await xpValue(pageA)).toBe(xpAfterB)
    expect(await xpValue(pageB)).toBe(xpAfterB)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 4 — task lifecycle across devices: create A, complete B, edit A, delete B', async ({ browser }) => {
    const email = uniqueEmail('s4')
    const password = 'TestPass123!'
    const title = `Draft report ${Date.now()}`
    const editedTitle = `${title} (revised)`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    // Create on A, see on B.
    await createTask(pageA, title)
    await syncNow(pageA)
    await syncNow(pageB)
    await expectTaskVisible(pageB, title, { filter: 'today' })

    // Complete on B, see on A (under the "completed" filter).
    await toggleTask(pageB, title)
    await syncNow(pageB)
    await syncNow(pageA)
    await expectTaskVisible(pageA, title, { filter: 'completed' })

    // Edit the title on A, see the new title on B.
    await editTaskTitle(pageA, title, editedTitle)
    await syncNow(pageA)
    await syncNow(pageB)
    await expectTaskVisible(pageB, editedTitle, { filter: 'completed' })

    // Delete on B, confirm gone on A.
    await goToRouteInApp(pageB, '/tasks')
    await pageB.getByRole('button', { name: 'completed', exact: true }).click()
    await deleteTask(pageB, editedTitle)
    await syncNow(pageB)
    await syncNow(pageA)
    // syncNow() leaves the page on /settings — the "completed" filter button only
    // exists on /tasks, so clicking it here with no navigation in between hung
    // forever waiting for an element that was never going to appear (confirmed via
    // a trace: the click had zero actionability progress for the rest of the test).
    await goToRouteInApp(pageA, '/tasks')
    await pageA.getByRole('button', { name: 'completed', exact: true }).click()
    await expectTaskAbsent(pageA, editedTitle)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 5 — goal created on A, progress updated on B, completion awards major-goal XP exactly once', async ({ browser }) => {
    const email = uniqueEmail('s5')
    const password = 'TestPass123!'
    const title = `Finish the draft ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    // Target of 1 — a single "+1" completes it, so the test can trigger the server-
    // computed major-goal XP (500) deterministically without many progress updates.
    await createGoal(pageA, title, 1, 'done')
    await syncNow(pageA)
    await syncNow(pageB)
    await expectGoalVisible(pageB, title)

    const xpBefore = await xpValue(pageB)
    await bumpGoal(pageB, title, 1) // 0 -> 1 == target -> completes the goal
    expect(await goalProgressText(pageB, title)).toContain('1/1')

    await syncNow(pageB)
    await syncNow(pageA)
    expect(await goalProgressText(pageA, title)).toContain('1/1')

    const xpAfter = await xpValue(pageA)
    expect(xpAfter).toBe(xpBefore + 500) // XP_REWARDS.majorGoal

    // Re-syncing both devices again must not award the 500 XP a second time.
    await syncNow(pageA)
    await syncNow(pageB)
    expect(await xpValue(pageA)).toBe(xpAfter)
    expect(await xpValue(pageB)).toBe(xpAfter)

    // Reversing completion (back to 0/1) must claw back exactly the 500 XP it granted.
    await bumpGoal(pageA, title, -1)
    await syncNow(pageA)
    await syncNow(pageB)
    expect(await xpValue(pageB)).toBe(xpAfter - 500)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 6 — project create/update/delete synchronizes across devices', async ({ browser }) => {
    const email = uniqueEmail('s6')
    const password = 'TestPass123!'
    const title = `Website revamp ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    await createProject(pageA, title)
    await syncNow(pageA)
    await syncNow(pageB)
    await expectProjectVisible(pageB, title)

    await setProjectStatus(pageB, title, 'in-progress')
    await syncNow(pageB)
    await syncNow(pageA)
    // The board groups cards by status column — confirm the card moved on Device A too.
    await goToRouteInApp(pageA, '/projects')
    const inProgressColumn = pageA.locator('div.rounded-2xl', { hasText: 'In progress' })
    await expect(inProgressColumn.getByText(title, { exact: true })).toBeVisible({ timeout: 20_000 })

    await deleteProject(pageA, title)
    await syncNow(pageA)
    await syncNow(pageB)
    await expectProjectAbsent(pageB, title)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 9 — account isolation: a second account never sees the first account\'s data', async ({ browser }) => {
    const emailOne = uniqueEmail('s9a')
    const emailTwo = uniqueEmail('s9b')
    const password = 'TestPass123!'
    const secretHabit = `Private habit ${Date.now()}`

    const ctx1 = await browser.newContext()
    const page1 = await ctx1.newPage()
    await registerNewAccount(page1, emailOne, password, 'Account One')
    await createHabit(page1, secretHabit)
    await syncNow(page1)
    await expectHabitVisible(page1, secretHabit)
    await ctx1.close()

    // A brand-new, fully independent context/profile — fresh guest, then a second,
    // unrelated account.
    const ctx2 = await browser.newContext()
    const page2 = await ctx2.newPage()
    await registerNewAccount(page2, emailTwo, password, 'Account Two')
    await syncNow(page2)
    await goToRouteInApp(page2, '/habits')
    await expect(page2.getByText(secretHabit, { exact: true })).toHaveCount(0)
    await ctx2.close()

    // Switching back to account one (fresh context again) must still see its own data.
    const ctx3 = await browser.newContext()
    const page3 = await ctx3.newPage()
    await loginExistingAccount(page3, emailOne, password)
    await syncNow(page3)
    await expectHabitVisible(page3, secretHabit)
    await ctx3.close()
  })

  test('Scenario 7 — offline device queues changes locally and auto-syncs on reconnect', async ({ browser }) => {
    const email = uniqueEmail('s7')
    const password = 'TestPass123!'
    const offlineHabit = `Offline habit ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)

    // Disconnect Device A.
    await ctxA.setOffline(true)

    await createHabit(pageA, offlineHabit)
    await expectHabitVisible(pageA, offlineHabit) // created locally even with no network

    // Refresh while still offline — the habit (and its queued mutation) must survive
    // in IndexedDB.
    await pageA.reload()
    await expectHabitVisible(pageA, offlineHabit)

    // Reconnect and let the debounced trigger (or an explicit Sync now) push it.
    await ctxA.setOffline(false)
    await syncNow(pageA)

    await syncNow(pageB)
    await expectHabitVisible(pageB, offlineHabit)

    await ctxA.close()
    await ctxB.close()
  })

  test('Scenario 8 — concurrent edits to the same habit on two offline devices resolve as a conflict, neither silently loses data', async ({ browser }) => {
    const email = uniqueEmail('s8')
    const password = 'TestPass123!'
    const originalName = `Shared habit ${Date.now()}`

    const ctxA = await browser.newContext()
    const pageA = await ctxA.newPage()
    await registerNewAccount(pageA, email, password, 'Device A User')
    await createHabit(pageA, originalName)
    await syncNow(pageA)

    const ctxB = await browser.newContext({ ...devices['Pixel 5'] })
    const pageB = await ctxB.newPage()
    await loginExistingAccount(pageB, email, password)
    await syncNow(pageB) // Device B bootstraps and now has the habit too, at version 1

    // Visit /habits once while still online — same as Device A already does via
    // createHabit() above. Routes are individually code-split (see router.tsx); a
    // route never opened before going offline has no cached copy of its JS chunk to
    // load from, so the FIRST visit while genuinely offline can fail (confirmed live:
    // without this, Device B crashed loading /habits for the first time while
    // offline — now contained by ChunkErrorBoundary instead of a blank page, but
    // still can't complete an edit with no network to fetch the never-loaded chunk
    // from). A real user opens pages while still connected too; this isn't the
    // offline-cold-start case Scenario 7 already covers.
    await expectHabitVisible(pageB, originalName)

    // Both devices go offline and edit the SAME habit's name differently.
    await ctxA.setOffline(true)
    await ctxB.setOffline(true)

    const dialogA = pageA.getByRole('dialog', { name: 'Edit habit' })
    await goToRouteInApp(pageA, '/habits')
    await pageA.locator('div.rounded-2xl.flex.flex-col', { hasText: originalName }).getByRole('button', { name: 'Edit' }).click()
    await dialogA.locator('input').first().fill(`${originalName} — from A`)
    await dialogA.getByRole('button', { name: 'Save changes' }).click()

    const dialogB = pageB.getByRole('dialog', { name: 'Edit habit' })
    await goToRouteInApp(pageB, '/habits')
    await pageB.locator('div.rounded-2xl.flex.flex-col', { hasText: originalName }).getByRole('button', { name: 'Edit' }).click()
    await dialogB.locator('input').first().fill(`${originalName} — from B`)
    await dialogB.getByRole('button', { name: 'Save changes' }).click()

    // Reconnect A first — its edit becomes version 2 on the server with no conflict.
    await ctxA.setOffline(false)
    await syncNow(pageA)

    // Reconnect B — its push carries baseVersion 1, but the server is now at version 2,
    // so this must surface as a conflict rather than silently overwriting A's edit or
    // being silently dropped.
    await ctxB.setOffline(false)
    await syncNow(pageB)

    await goToRouteInApp(pageB, '/settings')
    await expect(pageB.getByRole('button', { name: /Resolve \d+ conflict/ })).toBeVisible({ timeout: 20_000 })
    await pageB.getByRole('button', { name: /Resolve \d+ conflict/ }).click()
    await expect(pageB.getByText('edited on two devices')).toBeVisible()
    // Both versions are visible for the user to choose from — neither was silently discarded.
    await expect(pageB.getByText(`${originalName} — from A`)).toBeVisible()
    await expect(pageB.getByText(`${originalName} — from B`)).toBeVisible()

    // Resolve by keeping the server's (A's) version. Resolving doesn't auto-close the
    // conflicts modal (it just empties — see AccountSection.tsx's `handleResolve`), so
    // its backdrop is still covering the page and intercepts the next click until
    // explicitly closed.
    await pageB.getByRole('button', { name: 'Use cloud version' }).click()
    await pageB.getByRole('button', { name: 'Close' }).click()
    await syncNow(pageB)
    await expectHabitVisible(pageB, `${originalName} — from A`)

    await ctxA.close()
    await ctxB.close()
  })
})
