import { test, expect, request } from '@playwright/test'

/**
 * Smoke test 4 role.
 *
 * 4 demo account đã seed trong `run-seeds.ts`:
 *  - demo.client@cbt.vn     → /client/dashboard
 *  - demo.therapist@cbt.vn  → /therapist/dashboard
 *  - demo.supervisor@cbt.vn → /supervisor/dashboard
 *  - demo.admin@cbt.vn      → /admin/dashboard
 *
 * Test đăng nhập qua UI, verify chuyển hướng, và chụp screenshot dashboard để
 * người dùng so sánh trực quan số liệu từ BE (phải khác 0 nếu seed chạy đủ).
 *
 * 4 role chạy song song qua `fullyParallel: true`.
 */
const ACCOUNTS = {
  client: { email: 'demo.client@cbt.vn', dashboard: '/client/dashboard' },
  therapist: { email: 'demo.therapist@cbt.vn', dashboard: '/therapist/dashboard' },
  supervisor: { email: 'demo.supervisor@cbt.vn', dashboard: '/supervisor/dashboard' },
  admin: { email: 'demo.admin@cbt.vn', dashboard: '/admin/dashboard' },
}

const PASSWORD = process.env.SEED_DEMO_PASSWORD || '123456'

for (const [role, { email, dashboard }] of Object.entries(ACCOUNTS)) {
  test(`${role} đăng nhập → dashboard render với data thật`, async ({ page }) => {
    await page.goto('/login')
    await page.getByLabel(/email/i).fill(email)
    await page.getByLabel(/mật khẩu/i).fill(PASSWORD)
    await page.getByRole('button', { name: /đăng nhập/i }).click()

    // Sau login, BE trả cookie httpOnly; FE redirect theo role.
    await expect(page).toHaveURL(new RegExp(dashboard.replace('/', '\\/')))
    // Dashboard phải có heading — không phải màn hình trống.
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: 10_000 })

    await page.screenshot({ path: `test-results/${role}-dashboard.png`, fullPage: true })
  })
}

test('marketing page load được khi chưa đăng nhập', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.screenshot({ path: 'test-results/marketing-home.png', fullPage: true })
})

test('crisis hotline "115" hiện ở trang hỗ trợ khủng hoảng (nếu đăng nhập client)', async ({ page, context }) => {
  // Pre-seed cookie cho client (chạy nhanh hơn login UI).
  const ctx = await request.newContext({
    baseURL: process.env.BE_URL || 'http://localhost:8000/api/v1',
  })
  const csrf = await ctx.get('/auth/csrf').then((r) => r.data.csrfToken)
  await ctx.post('/auth/login', {
    data: { email: 'demo.client@cbt.vn', password: PASSWORD },
    headers: { 'X-CSRF-Token': csrf },
  })
  // Copy cookie sang page context.
  const cookies = await ctx.storageState()
  await context.addCookies(cookies.cookies)

  await page.goto('/client/crisis-support')
  await expect(page.getByText('115').first()).toBeVisible({ timeout: 10_000 })
  await page.screenshot({ path: 'test-results/crisis-support.png', fullPage: true })
})