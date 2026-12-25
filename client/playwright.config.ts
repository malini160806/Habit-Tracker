import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  // The Phase 8 cross-device sync specs each drive two real browser contexts through
  // several full register/sync/assert round-trips against a real backend — well beyond
  // Playwright's 30s default. Simple specs just finish well under this.
  timeout: 480_000,
  use: {
    baseURL: 'http://localhost:4173',
    // Low-memory environment: collect diagnostics only for tests that actually fail,
    // and skip video entirely (its continuous recording overhead isn't worth it when
    // a screenshot + trace already cover these failures).
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
