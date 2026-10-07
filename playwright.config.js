/**
 * Playwright config — E2E cho tích hợp AI trên CBT Portal.
 *
 * Test giả định:
 * - BE API chạy ở http://localhost:8000 (đã có VILAO_API_KEY trong .env).
 * - FE dev server chạy ở http://localhost:5173.
 * - Đã seed DB với 4 demo accounts (SEED_DEMO_PASSWORD = 123456).
 */
import { defineConfig, devices } from '@playwright/test'

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:5173'

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000, // LLM có thể chậm 30-60s, đặc biệt quiz/SOAP.
  expect: { timeout: 15_000 },
  fullyParallel: false, // Tránh rate-limit BE khi gọi AI đồng thời.
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: [['list'], ['json', { outputFile: 'playwright-report/results.json' }]],
  outputDir: 'playwright-report/',
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
})