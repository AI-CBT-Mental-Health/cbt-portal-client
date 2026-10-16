/**
 * @file API helper — wrapper cho các endpoint BE thường dùng trong test.
 *
 * Ưu điểm:
 *   - Centralize URL (một chỗ chỉnh khi đổi prefix).
 *   - Tự động lấy CSRF token trước mỗi request ghi (POST/PUT/PATCH/DELETE).
 *   - Cookie persist trong `request` context (Playwright tự share).
 *
 * Lưu ý: helper này dùng `page.request` (cùng BrowserContext) để cookie
 * session persist giữa page navigation và API call. KHÔNG dùng `request` từ
 * fixture — sẽ tạo context mới, mất cookie.
 */

const DEFAULT_API = process.env.E2E_API_URL ?? 'http://localhost:3000/api/v1'

/** Gọi endpoint, tự thêm CSRF header nếu là method ghi. */
export async function apiCall(page, method, path, body) {
  const url = path.startsWith('http') ? path : `${DEFAULT_API}${path}`

  const headers = { 'Content-Type': 'application/json' }
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
    headers['X-CSRF-Token'] = await getCsrfToken(page)
  }

  const opts = { method: method.toUpperCase(), headers }
  if (body !== undefined) opts.data = body

  const resp = await page.request.fetch(url, opts)
  const text = await resp.text()
  let json
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  return { status: resp.status(), ok: resp.ok(), body: json }
}

/**
 * Lấy CSRF token (BE rotate mỗi session) — cache trong closure để tránh gọi
 * BE thừa.
 */
let _csrfCache = { value: null, expires: 0 }
async function getCsrfToken(page) {
  if (_csrfCache.value && Date.now() < _csrfCache.expires) return _csrfCache.value
  const resp = await page.request.get(`${DEFAULT_API}/auth/csrf`)
  if (!resp.ok()) throw new Error(`Không lấy được CSRF: ${resp.status()}`)
  const body = await resp.json()
  _csrfCache = { value: body.csrfToken, expires: Date.now() + 10 * 60 * 1000 }
  return body.csrfToken
}

/** Reset CSRF cache (gọi sau khi logout/login). */
export function clearCsrfCache() {
  _csrfCache = { value: null, expires: 0 }
}
