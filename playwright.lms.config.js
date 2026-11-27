import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '07-therapy-learning.spec.js',
  timeout: 60000,
  workers: 1,
  reporter: 'list',
  outputDir: '../.cursor/mcp-artifacts/playwright/test-results',
  use: {
    baseURL: process.env.E2E_WEB_URL || 'http://localhost:5173',
    browserName: 'chromium',
    locale: 'vi-VN',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
})
