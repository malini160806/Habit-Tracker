import { test, expect } from '@playwright/test'

test('new guest can skip onboarding, land on the dashboard, and complete a habit for XP', async ({ page }) => {
  await page.goto('/')

  // Onboarding should appear for a brand-new guest profile.
  await expect(page.getByText('Life OS 2027')).toBeVisible()
  await page.getByText('Skip for now').click()

  // Lands on the Today dashboard.
  await expect(page).toHaveURL(/\/today$/)
  await expect(page.getByRole('heading', { name: /Good (morning|afternoon|evening|night)/ })).toBeVisible()

  // The habit tracker widget should show the seeded default habits.
  await expect(page.getByText('Habit tracker', { exact: true })).toBeVisible()

  // Starting XP is 0.
  await expect(page.getByText('0 XP').first()).toBeVisible()

  // Complete the first habit in the list.
  const firstHabitRow = page.getByRole('button').filter({ hasText: /Wake up early|Drink eight glasses|Exercise|Read 20 pages|Journaling/ }).first()
  await firstHabitRow.click()

  // XP should now be greater than zero somewhere on the page (header or sidebar).
  await expect(page.getByText(/\b[1-9][0-9]* XP\b/).first()).toBeVisible({ timeout: 5000 })
})
