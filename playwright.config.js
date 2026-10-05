import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright config — smoke test 4 role x 1 marketing route.
 *
 * Môi trường chạy cần:
 *  - MSSQL Docker: `docker compose -f api-cbt-portal-client/docker/docker-compose.yml up -d`
 *  - BE: `cd api-cbt-portal-client && npm run seed && npm run dev` (port 8000)
 *  - FE: `cd cbt-portal-client && npm run dev` (port 5173)
 *
 * 4 demo account đều dùng password `123456` (`SEED_DEMO_PASSWORD`).
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.FE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: process.env.SKIP_WEB_SERVER
    ? undefined
    : [
        {
          command: 'cd ../api-cbt-portal-client && npm run dev',
          url: 'http://localhost:8000/api/v1/health',
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
      ],
})