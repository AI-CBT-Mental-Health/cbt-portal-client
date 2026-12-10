import axios from 'axios'

import { apiBaseUrl } from '../config/env'
import { toAppError } from '../errors/AppError'

import { useAuthStore } from '@/stores/authStore'

/**
 * @file httpClient — axios instance cho API thật.
 *
 * Phiên đăng nhập nằm trong httpOnly cookie:
 *  - `withCredentials: true` để browser gửi cookie tới BE khác origin.
 *  - Mọi request đổi state (POST/PATCH/PUT/DELETE) phải kèm header
 *    `X-CSRF-Token` — BE dùng signed double-submit cookie để chống CSRF.
 *  - 401 sẽ thử refresh một lần rồi retry, đồng thời chống gọi refresh song song.
 */

/** Header chứa CSRF token (phải khớp `CSRF_HEADER` ở BE). */
const CSRF_HEADER = 'X-CSRF-Token'

/** Method không đổi state — không cần CSRF token (khớp `ignoredMethods` ở BE). */
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** Endpoint này được BE miễn CSRF, tự gọi lấy token sẽ vô nghĩa. */
const CSRF_ENDPOINT = '/auth/csrf'

export const httpClient = axios.create({
  baseURL: apiBaseUrl,
  // LLM (Vilao/kimi-k3) mất 14-40s để draft SOAP/quiz/coach → timeout 60s.
  // CSRF/auth/refresh giữ 15s trong helper riêng (xem `fetchCsrfToken`).
  timeout: 60_000,
  // Bắt buộc: không có thì cookie không được gửi cross-origin.
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

/**
 * CSRF token đang cache + promise dùng chung.
 *
 * Nhiều request có thể cùng lúc cần token (React render song song). Dùng
 * chung một promise để chỉ gọi `GET /auth/csrf` đúng một lần.
 *
 * @type {string|null}
 */
let csrfToken = null

/** @type {Promise<string>|null} */
let csrfRequest = null

/**
 * Thời điểm (ms) cache CSRF được lấy lần cuối. BE rotate access token mỗi
 * 15 phút (xem cookieAuth.ts) → CSRF token cũ cũng vô hiệu vì nó được ký
 * với session identifier. Refresh CSRF mỗi 14 phút để chắc chắn không bao
 * giờ dùng token hết hạn (xem lỗi 403 ở `/clients/:id/assessment/score`).
 *
 * @type {number}
 */
let csrfFetchedAt = 0
const CSRF_TTL_MS = 14 * 60 * 1000

/** Refresh đang chạy — các request 401 cùng lúc sẽ chờ chung một lần gọi. */
let refreshRequest = null

/**
 * Lấy CSRF token, có cache. Cache tự hết hạn sau 14 phút (an toàn hơn 15 phút
 * rotate access token của BE) và khi bị `clearCsrfToken` xoá thủ công.
 *
 * @returns {Promise<string>}
 */
async function fetchCsrfToken() {
  if (csrfToken && Date.now() - csrfFetchedAt < CSRF_TTL_MS) return csrfToken
  if (csrfRequest) return csrfRequest

  csrfRequest = axios
    .get(`${apiBaseUrl}${CSRF_ENDPOINT}`, { withCredentials: true, timeout: 15000 })
    .then((resp) => {
      csrfToken = resp.data?.csrfToken ?? null
      csrfFetchedAt = Date.now()
      return csrfToken
    })
    .finally(() => {
      csrfRequest = null
    })

  return csrfRequest
}

/** Xoá cache token (sau refresh, sau 403 CSRF, hoặc khi đăng xuất). */
function clearCsrfToken() {
  csrfToken = null
  csrfFetchedAt = 0
  csrfRequest = null
}

httpClient.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toUpperCase()
  if (SAFE_METHODS.has(method)) return config
  // Endpoint miễn CSRF — gọi lấy token sẽ tạo vòng lặp.
  if ((config.url || '').includes(CSRF_ENDPOINT)) return config

  try {
    const token = await fetchCsrfToken()
    if (token) {
      config.headers = config.headers || {}
      config.headers[CSRF_HEADER] = token
    }
  } catch {
    // Không lấy được token thì cứ gửi đi: BE trả 403 với thông báo rõ ràng,
    // hơn là im lặng nuốt lỗi ở tầng interceptor.
  }
  return config
})

/** Đánh dấu request đã thử refresh để không lặp vô hạn khi 401. */
const RETRIED_FLAG = '__cbtRetried'
const CSRF_RETRIED_FLAG = '__cbtCsrfRetried'

httpClient.interceptors.response.use(
  (resp) => resp.data,
  async (error) => {
    const config = error?.config

    // 401 hết phiên → thử refresh một lần rồi retry.
    if (error?.response?.status === 401 && config && !config[RETRIED_FLAG]) {
      config[RETRIED_FLAG] = true
      try {
        await refreshSession()
        // Refresh đã xoay refresh token → CSRF token cũ không còn hợp lệ.
        clearCsrfToken()
        return await httpClient.request(config)
      } catch {
        handleSessionExpired()
      }
    }

    // 403 vì CSRF token cũ (access token đã rotate nhưng FE cache CSRF cũ) →
    // xoá cache, lấy token mới, retry 1 lần. Tránh bắt user đăng nhập lại chỉ
    // vì lý do kỹ thuật của session rotation.
    if (error?.response?.status === 403 && config && !config[CSRF_RETRIED_FLAG]) {
      const body = error.response?.data
      const isCsrf = body?.error?.code === 'FORBIDDEN' && /csrf/i.test(body?.error?.message ?? '')
      if (isCsrf) {
        config[CSRF_RETRIED_FLAG] = true
        clearCsrfToken()
        return await httpClient.request(config)
      }
    }

    return Promise.reject(toAppError(error))
  },
)

/**
 * Xoay access token. Cookie tự được gửi nên không cần truyền body.
 *
 * @returns {Promise<void>}
 */
async function refreshSession() {
  if (!refreshRequest) {
    refreshRequest = axios
      .post(`${apiBaseUrl}/auth/refresh`, {}, { withCredentials: true, timeout: 15000 })
      .then(() => undefined)
      .finally(() => {
        refreshRequest = null
      })
  }
  return refreshRequest
}

/**
 * Phiên không thể cứu: xoá cache và đưa người dùng về trang đăng nhập.
 *
 * Không redirect khi chính request đó là `/auth/login` hoặc `/auth/me` —
 * nếu không sẽ bắt người dùng đăng nhập lại liên tục.
 */
function handleSessionExpired() {
  clearCsrfToken()
  useAuthStore.getState().clear()

  const url = window.location.pathname
  const isAuthRoute = url === '/login' || url === '/register'
  if (!isAuthRoute) {
    window.location.assign(`/login?next=${encodeURIComponent(url)}`)
  }
}

/**
 * Wrapper gọn cho các call không qua hook.
 *
 * @param {string} path — đường dẫn tương đối so với `apiBaseUrl`, ví dụ `/auth/me`
 * @param {object} [opts]
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [opts.method='GET']
 * @param {object} [opts.body]
 * @param {object} [opts.params]
 * @returns {Promise<any>}
 */
export async function apiFetch(path, opts = {}) {
  const method = opts.method || 'GET'
  return httpClient.request({
    method,
    url: path,
    data: opts.body,
    params: opts.params,
    signal: opts.signal,
  })
}
