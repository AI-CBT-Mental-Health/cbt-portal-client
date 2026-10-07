/**
 * @file Sanity test — login flow + AI status endpoint.
 *
 * Mục đích: xác nhận auth + AI module wire-up trước khi chạy các test scenario.
 * Nếu test này fail, mọi test phía dưới cũng sẽ fail — fix auth/config trước.
 */
import { test, expect } from '@playwright/test'
import { loginAs, DEMO_ACCOUNTS } from './_helpers.js'

test.describe.serial('AI Integration — Auth + Status', () => {
  test('BE AI status endpoint reachable (staff only)', async ({ page, request }) => {
    // 1. Lấy CSRF cookie + token qua API request trực tiếp.
    const csrfResp = await request.get('http://localhost:8000/api/v1/auth/csrf')
    expect(csrfResp.ok()).toBeTruthy()
    const { csrfToken: csrf } = await csrfResp.json()

    // 2. Login therapist (staff).
    const loginResp = await request.post('http://localhost:8000/api/v1/auth/login', {
      headers: { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
      data: { email: DEMO_ACCOUNTS.therapist.email, password: '123456' },
    })
    expect(loginResp.ok(), `Login failed: ${await loginResp.text()}`).toBeTruthy()

    // 3. Refresh CSRF sau khi login (secret xoay) + dùng cookie vừa set.
    const csrf2Resp = await request.get('http://localhost:8000/api/v1/auth/csrf')
    const { csrfToken: csrf2 } = await csrf2Resp.json()

    // 4. GET /ai/status — phải trả costMonthVnd + callCount.
    const status = await request.get('http://localhost:8000/api/v1/ai/status', {
      headers: { 'X-CSRF-Token': csrf2 },
    })
    expect(status.ok(), `Status failed: ${await status.text()}`).toBeTruthy()
    const body = await status.json()
    expect(body).toHaveProperty('costMonthVnd')
    expect(body).toHaveProperty('callCount')
    expect(typeof body.costMonthVnd).toBe('number')
    expect(typeof body.callCount).toBe('number')
  })

  test('Client role bị chặn khỏi /ai/status (403/401)', async ({ page, request }) => {
    // Login client.
    const csrfResp = await request.get('http://localhost:8000/api/v1/auth/csrf')
    const { csrfToken: csrf } = await csrfResp.json()
    const loginResp = await request.post('http://localhost:8000/api/v1/auth/login', {
      headers: { 'X-CSRF-Token': csrf, 'Content-Type': 'application/json' },
      data: { email: DEMO_ACCOUNTS.client.email, password: '123456' },
    })
    expect(loginResp.ok()).toBeTruthy()

    // Refresh CSRF.
    const csrf2Resp = await request.get('http://localhost:8000/api/v1/auth/csrf')
    const { csrfToken: csrf2 } = await csrf2Resp.json()

    const status = await request.get('http://localhost:8000/api/v1/ai/status', {
      headers: { 'X-CSRF-Token': csrf2 },
    })
    expect([401, 403]).toContain(status.status())
  })
})