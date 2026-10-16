/**
 * @file 00 — Smoke test (chạy nhanh < 30s) để verify pipeline E2E.
 *
 * Mục đích:
 *   1. Verify stack (BE + FE + DB) live.
 *   2. Verify Playwright + POM infrastructure hoạt động.
 *   3. Phát hiện sớm vấn đề (zod validation, port, CORS, ...) trước khi chạy
 *      full-flow dài 5-8 phút.
 *
 * KHÔNG đăng ký user mới (vì zod email có thể strict với domain `.local`).
 * Chỉ verify FE load + register page render + navigation giữa các page.
 */

import { test, expect } from '../fixtures/index.js'
import { stepShot } from '../helpers/screenshot.js'

const FLOW = '00-smoke'

test.describe('Smoke — pipeline hoạt động', () => {
  test('landing page load + navigate register/login', async ({ page, registerPage, loginPage }) => {
    // 1. Landing
    await page.goto('/')
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15_000 })
    await stepShot(page, FLOW, '01-landing')

    // 2. Register page
    await registerPage.goto()
    await expect(registerPage.fullNameInput).toBeVisible()
    await stepShot(page, FLOW, '02-register-form')

    // 3. Login page
    await loginPage.goto()
    await expect(loginPage.emailInput).toBeVisible()
    await stepShot(page, FLOW, '03-login-form')

    // 4. Counselors page (public) — không cần auth
    await page.goto('/counselors')
    await expect(page).toHaveURL(/\/counselors$/)
    await stepShot(page, FLOW, '04-counselors-public')

    // 5. Articles page
    await page.goto('/articles')
    await expect(page).toHaveURL(/\/articles$/)
    await stepShot(page, FLOW, '05-articles-public')
  })

  test('client dashboard redirect khi chưa login', async ({ page }) => {
    await page.goto('/client/dashboard')
    // AppShell + RoleGuard phải redirect về /login.
    await page.waitForURL(/\/login/, { timeout: 10_000 })
    await stepShot(page, FLOW, '06-redirect-to-login')
  })
})
