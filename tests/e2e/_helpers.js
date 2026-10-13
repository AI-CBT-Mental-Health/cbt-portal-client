/**
 * Helper cho Playwright E2E tests — login + thao tác chung.
 *
 * Demo accounts (password: 123456 — match SEED_DEMO_PASSWORD ở BE):
 *   - demo.client@cbt.vn    (role: client)
 *   - demo.therapist@cbt.vn (role: therapist)
 *   - demo.supervisor@cbt.vn (role: supervisor)
 *   - demo.admin@cbt.vn     (role: admin)
 */

export const DEMO_PASSWORD = '123456'

export const DEMO_ACCOUNTS = {
  client: { email: 'demo.client@cbt.vn', home: '/client/dashboard' },
  therapist: { email: 'demo.therapist@cbt.vn', home: '/therapist/dashboard' },
  supervisor: { email: 'demo.supervisor@cbt.vn', home: '/supervisor/dashboard' },
  admin: { email: 'demo.admin@cbt.vn', home: '/admin/dashboard' },
}

/**
 * Login qua FE form. Sau khi submit, navigate tới role's home.
 *
 * @param {import('@playwright/test').Page} page
 * @param {'client'|'therapist'|'supervisor'|'admin'} role
 */
export async function loginAs(page, role) {
  const acc = DEMO_ACCOUNTS[role]
  if (!acc) throw new Error(`Unknown role: ${role}`)
  // Gọi API login qua page.request (cùng cookie context) → cookie persist qua
  // FE navigation. Cách này tránh flake phải FE form + rate-limit trên /login UI.
  const csrfResp = await page.request.get(`${apiOrigin()}/api/v1/auth/csrf`)
  const { csrfToken } = await csrfResp.json()
  const loginResp = await page.request.post(`${apiOrigin()}/api/v1/auth/login`, {
    headers: { 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
    data: { email: acc.email, password: DEMO_PASSWORD },
  })
  if (!loginResp.ok()) {
    throw new Error(`Login failed: ${loginResp.status()} ${await loginResp.text()}`)
  }
  // Navigate để client-side router pick up user state.
  await page.goto(acc.home)
  await page.waitForLoadState('networkidle')
}

/** @returns {string} BE API origin */
function apiOrigin() {
  return process.env.E2E_API_ORIGIN || 'http://localhost:8000'
}

/**
 * Intercept AI endpoint và đợi response trả về `result !== null` (LLM
 * call thành công). Trả về response body để test assert thêm.
 *
 * Dùng `waitForResponse` để biết LLM đã thật sự trả lời (không phải null).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string|RegExp} endpoint
 * @returns {Promise<import('@playwright/test').Response>}
 */
export function waitForAiEndpoint(page, endpoint) {
  return page.waitForResponse(
    (resp) => {
      const u = new URL(resp.url())
      return typeof endpoint === 'string'
        ? u.pathname.endsWith(endpoint)
        : endpoint.test(u.pathname)
    },
    { timeout: 60_000 },
  )
}

/**
 * Đợi AI endpoint trả về kết quả có `result !== null` (LLM thật sự trả lời).
 * Nếu chỉ trả `{ result: null }` (fallback) thì coi như test FAIL — đó là
 * dấu hiệu AI integration chưa thành công.
 *
 * Có thể có response null đến trước (BE fast-path keyword → null result),
 * nên ta đợi tối đa `maxAttempts` response rồi lấy response có result khác null.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} endpoint
 * @returns {Promise<object>} parsed JSON body
 */
export async function expectAiSuccess(page, endpoint) {
  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    try {
      const resp = await page.waitForResponse(
        (r) => {
          if (r.request().method() !== 'POST') return false
          const u = new URL(r.url())
          return u.pathname.endsWith(endpoint)
        },
        { timeout: Math.max(2_000, deadline - Date.now()) },
      )
      if (!resp.ok()) continue
      const body = await resp.json()
      if (body?.result != null) return body.result
      // null result — tiếp tục đợi response tiếp theo
    } catch (e) {
      throw new Error(`Timeout waiting for AI ${endpoint}: ${e.message}`)
    }
  }
  throw new Error(`Timeout waiting for AI ${endpoint} to return non-null result`)
}