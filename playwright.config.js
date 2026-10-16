/**
 * @file Playwright config cho bộ E2E full-flow doanh nghiệp.
 *
 * Chạy được bằng:
 *   npm run e2e:full           # chạy tất cả flow (headless)
 *   npm run e2e:full:headed    # chạy có cửa sổ trình duyệt (debug)
 *   npm run e2e:full:ui        # chạy với Playwright UI mode
 *
 * Cấu hình này dùng `globalSetup` để reset DB qua `sqlcmd` (chạy qua WSL) trước
 * toàn bộ test suite — đảm bảo mỗi lần chạy đều bắt đầu từ DB sạch, không phụ
 * thuộc state từ lần chạy trước.
 *
 * Screenshot được chụp tự động ở các bước quan trọng (xem `helpers/screenshot.js`)
 * và lưu vào `tests/e2e-full-flow/artifacts/screenshots/<flow>/<step>.png`. Đồng
 * thời video được record lại toàn bộ test session.
 */

import { defineConfig, devices } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const PORT = Number(process.env.E2E_PORT ?? 3000)
const WEB_BASE_URL = process.env.E2E_WEB_URL ?? 'http://localhost:5173'
const API_BASE_URL = process.env.E2E_API_URL ?? `http://localhost:${PORT}/api/v1`

export default defineConfig({
  testDir: './tests/e2e-full-flow',

  // Tối đa 1 test fail thì dừng cả worker — fail-fast cho CI.
  maxFailures: process.env.CI ? 1 : undefined,

  // Mặc định 1 worker để tránh 2 test cùng gọi API register đè lên nhau
  // (cùng email sẽ bị 409). Khi cần parallel → set E2E_WORKERS=2.
  fullyParallel: false,
  workers: Number(process.env.E2E_WORKERS ?? 1),

  // Thời gian chờ cho mỗi test (toàn bộ file test). Flow full phải login nhiều
  // role + chờ real-time chat, nên cho 5 phút.
  timeout: 5 * 60 * 1000,

  // Mỗi expect() chờ tối đa 10s (UI tải từ API thật có thể chậm).
  expect: { timeout: 10_000 },

  // Trước khi vào test → reset DB. globalSetup chạy 1 lần duy nhất trước
  // toàn bộ workers.
  globalSetup: resolve(__dirname, 'tests/e2e-full-flow/helpers/global-setup.js'),

  reporter: [
    ['list'],
    ['html', { outputFolder: 'tests/e2e-full-flow/artifacts/html-report', open: 'never' }],
    [
      'json',
      { outputFile: 'tests/e2e-full-flow/artifacts/test-results.json' },
    ],
  ],

  use: {
    baseURL: WEB_BASE_URL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,

    // Trace đầy đủ để debug khi fail (xem lại trace.zip trong CI artifacts).
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',

    // Viewport 1440x900 (chuẩn laptop dev) — đủ rộng cho dashboard 4 cột.
    viewport: { width: 1440, height: 900 },

    // Locale + timezone khớp với user Việt Nam (FE render ngày tháng theo locale).
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
  },

  projects: [
    {
      name: 'full-flow',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  // Metadata inject cho test qua `test.info().project.metadata` (debug).
  metadata: {
    webBaseUrl: WEB_BASE_URL,
    apiBaseUrl: API_BASE_URL,
    node: process.version,
  },
})
