import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: 'notifications.spec.js',
  timeout: 30000,
  workers: 1,
  reporter: 'list',
  outputDir: '../.cursor/mcp-artifacts/playwright/notifications',
  use: {
    baseURL: process.env.E2E_WEB_URL || 'http://localhost:5173',
    browserName: 'chromium',
    locale: 'vi-VN',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
