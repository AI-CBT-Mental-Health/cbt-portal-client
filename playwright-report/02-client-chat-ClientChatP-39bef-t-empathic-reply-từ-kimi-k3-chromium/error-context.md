# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-client-chat.spec.js >> ClientChatPage — AI Integration >> chat analyze: sentiment + empathic reply từ kimi-k3
- Location: tests\e2e\02-client-chat.spec.js:22:3

# Error details

```
Error: Login failed: 429 {"error":{"code":"RATE_LIMITED","message":"So lan thu dang nhap qua nhieu, vui long thu lai sau","stack":"AppError: So lan thu dang nhap qua nhieu, vui long thu lai sau\n    at Object.handler (D:\\Sources\\ai-cbt-mental-health\\api-cbt-portal-client\\src\\core\\http\\rateLimit.ts:13:12)\n    at file:///D:/Sources/ai-cbt-mental-health/api-cbt-portal-client/node_modules/express-rate-limit/dist/index.mjs:1015:16\n    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)\n    at async file:///D:/Sources/ai-cbt-mental-health/api-cbt-portal-client/node_modules/express-rate-limit/dist/index.mjs:836:5"}}
```

# Test source

```ts
  1   | /**
  2   |  * Helper cho Playwright E2E tests — login + thao tác chung.
  3   |  *
  4   |  * Demo accounts (password: 123456 — match SEED_DEMO_PASSWORD ở BE):
  5   |  *   - demo.client@cbt.vn    (role: client)
  6   |  *   - demo.therapist@cbt.vn (role: therapist)
  7   |  *   - demo.supervisor@cbt.vn (role: supervisor)
  8   |  *   - demo.admin@cbt.vn     (role: admin)
  9   |  */
  10  | 
  11  | export const DEMO_PASSWORD = '123456'
  12  | 
  13  | export const DEMO_ACCOUNTS = {
  14  |   client: { email: 'demo.client@cbt.vn', home: '/client/dashboard' },
  15  |   therapist: { email: 'demo.therapist@cbt.vn', home: '/therapist/dashboard' },
  16  |   supervisor: { email: 'demo.supervisor@cbt.vn', home: '/supervisor/dashboard' },
  17  |   admin: { email: 'demo.admin@cbt.vn', home: '/admin/dashboard' },
  18  | }
  19  | 
  20  | /**
  21  |  * Login qua FE form. Sau khi submit, navigate tới role's home.
  22  |  *
  23  |  * @param {import('@playwright/test').Page} page
  24  |  * @param {'client'|'therapist'|'supervisor'|'admin'} role
  25  |  */
  26  | export async function loginAs(page, role) {
  27  |   const acc = DEMO_ACCOUNTS[role]
  28  |   if (!acc) throw new Error(`Unknown role: ${role}`)
  29  |   // Gọi API login qua page.request (cùng cookie context) → cookie persist qua
  30  |   // FE navigation. Cách này tránh flake phải FE form + rate-limit trên /login UI.
  31  |   const csrfResp = await page.request.get(`${apiOrigin()}/api/v1/auth/csrf`)
  32  |   const { csrfToken } = await csrfResp.json()
  33  |   const loginResp = await page.request.post(`${apiOrigin()}/api/v1/auth/login`, {
  34  |     headers: { 'X-CSRF-Token': csrfToken, 'Content-Type': 'application/json' },
  35  |     data: { email: acc.email, password: DEMO_PASSWORD },
  36  |   })
  37  |   if (!loginResp.ok()) {
> 38  |     throw new Error(`Login failed: ${loginResp.status()} ${await loginResp.text()}`)
      |           ^ Error: Login failed: 429 {"error":{"code":"RATE_LIMITED","message":"So lan thu dang nhap qua nhieu, vui long thu lai sau","stack":"AppError: So lan thu dang nhap qua nhieu, vui long thu lai sau\n    at Object.handler (D:\\Sources\\ai-cbt-mental-health\\api-cbt-portal-client\\src\\core\\http\\rateLimit.ts:13:12)\n    at file:///D:/Sources/ai-cbt-mental-health/api-cbt-portal-client/node_modules/express-rate-limit/dist/index.mjs:1015:16\n    at process.processTicksAndRejections (node:internal/process/task_queues:104:5)\n    at async file:///D:/Sources/ai-cbt-mental-health/api-cbt-portal-client/node_modules/express-rate-limit/dist/index.mjs:836:5"}}
  39  |   }
  40  |   // Navigate để client-side router pick up user state.
  41  |   await page.goto(acc.home)
  42  |   await page.waitForLoadState('networkidle')
  43  | }
  44  | 
  45  | /** @returns {string} BE API origin */
  46  | function apiOrigin() {
  47  |   return process.env.E2E_API_ORIGIN || 'http://localhost:8000'
  48  | }
  49  | 
  50  | /**
  51  |  * Intercept AI endpoint và đợi response trả về `result !== null` (LLM
  52  |  * call thành công). Trả về response body để test assert thêm.
  53  |  *
  54  |  * Dùng `waitForResponse` để biết LLM đã thật sự trả lời (không phải null).
  55  |  *
  56  |  * @param {import('@playwright/test').Page} page
  57  |  * @param {string|RegExp} endpoint
  58  |  * @returns {Promise<import('@playwright/test').Response>}
  59  |  */
  60  | export function waitForAiEndpoint(page, endpoint) {
  61  |   return page.waitForResponse(
  62  |     (resp) => {
  63  |       const u = new URL(resp.url())
  64  |       return typeof endpoint === 'string'
  65  |         ? u.pathname.endsWith(endpoint)
  66  |         : endpoint.test(u.pathname)
  67  |     },
  68  |     { timeout: 60_000 },
  69  |   )
  70  | }
  71  | 
  72  | /**
  73  |  * Đợi AI endpoint trả về kết quả có `result !== null` (LLM thật sự trả lời).
  74  |  * Nếu chỉ trả `{ result: null }` (fallback) thì coi như test FAIL — đó là
  75  |  * dấu hiệu AI integration chưa thành công.
  76  |  *
  77  |  * Có thể có response null đến trước (BE fast-path keyword → null result),
  78  |  * nên ta đợi tối đa `maxAttempts` response rồi lấy response có result khác null.
  79  |  *
  80  |  * @param {import('@playwright/test').Page} page
  81  |  * @param {string} endpoint
  82  |  * @returns {Promise<object>} parsed JSON body
  83  |  */
  84  | export async function expectAiSuccess(page, endpoint) {
  85  |   const deadline = Date.now() + 60_000
  86  |   while (Date.now() < deadline) {
  87  |     try {
  88  |       const resp = await page.waitForResponse(
  89  |         (r) => {
  90  |           if (r.request().method() !== 'POST') return false
  91  |           const u = new URL(r.url())
  92  |           return u.pathname.endsWith(endpoint)
  93  |         },
  94  |         { timeout: Math.max(2_000, deadline - Date.now()) },
  95  |       )
  96  |       if (!resp.ok()) continue
  97  |       const body = await resp.json()
  98  |       if (body?.result != null) return body.result
  99  |       // null result — tiếp tục đợi response tiếp theo
  100 |     } catch (e) {
  101 |       throw new Error(`Timeout waiting for AI ${endpoint}: ${e.message}`)
  102 |     }
  103 |   }
  104 |   throw new Error(`Timeout waiting for AI ${endpoint} to return non-null result`)
  105 | }
```