/**
 * Upload API — wrapper cho các endpoint BE `/uploads/*`.
 *
 * Dùng fetch trực tiếp thay vì `httpClient` (axios) vì:
 * - Axios serialize FormData kém (cần hack thêm config)
 * - Fetch native hỗ trợ progress event qua ReadableStream
 * - CSRF token tự đính kèm qua httpClient thì lại serialize FormData mất
 *
 * Cookie auth + CSRF token vẫn được browser tự gửi (withCredentials) và
 * `X-CSRF-Token` header ta tự fetch từ helper chung.
 */
import { apiBaseUrl } from '../config/env'

import { useAuthStore } from '@/stores/authStore'

/** Lấy CSRF token từ httpClient's cache. Phải gọi qua httpClient để tận dụng cache. */
async function getCsrfToken() {
  // Lazy import để tránh circular dep (httpClient cũng dùng authStore).
  const { httpClient } = await import('../http/httpClient')
  // Gọi 1 GET nhỏ để trigger CSRF flow; httpClient interceptor sẽ tự cache token.
  // Tuy nhiên ta cần CHÍNH token, không phải data. Vì httpClient chưa expose
  // token, dùng trick: gọi endpoint `/auth/csrf` nếu có, fallback lấy từ DOM.
  try {
    // Endpoint /auth/csrf trả về { csrfToken } — gọi lại để đảm bảo token fresh.
    const resp = await httpClient.get('/auth/csrf')
    return resp?.csrfToken ?? null
  } catch {
    return null
  }
}

/**
 * Upload 1 file ảnh lên Cloudinary (qua BE).
 *
 * @param {File} file
 * @param {object} [options]
 * @param {'avatars'|'content'|'handouts'|'quiz'|'misc'} [options.scope='misc']
 * @param {string} [options.publicId] - publicId mong muốn (vd user-<id>-avatar)
 * @param {(progress: number) => void} [options.onProgress]
 * @returns {Promise<UploadResult>}
 */
export async function uploadImage(file, options = {}) {
  return uploadFile(file, { ...options, endpoint: '/uploads/image' })
}

/**
 * Upload file nhị phân (PDF, video, document) lên Cloudinary (qua BE).
 */
export async function uploadFile(file, options = {}) {
  const endpoint = options.endpoint ?? '/uploads/file'
  const url = `${apiBaseUrl}${endpoint}${buildQueryString(options)}`

  const formData = new FormData()
  formData.append('file', file)

  const csrfToken = await getCsrfToken()
  const headers = {}
  if (csrfToken) headers['X-CSRF-Token'] = csrfToken

  // XMLHttpRequest để có progress event (fetch chưa support upload progress).
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', url, true)
    xhr.withCredentials = true
    xhr.timeout = 120_000 // upload có thể chậm với file lớn

    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v))

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && typeof options.onProgress === 'function') {
        options.onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const body = JSON.parse(xhr.responseText)
          resolve(body.data ?? body)
        } catch (err) {
          reject(new Error('Response không phải JSON hợp lệ'))
        }
        return
      }
      // 401 → session expired, redirect về login
      if (xhr.status === 401) {
        useAuthStore.getState().clear()
        const next = encodeURIComponent(window.location.pathname)
        window.location.assign(`/login?next=${next}`)
      }
      let message = `Upload thất bại (${xhr.status})`
      try {
        const body = JSON.parse(xhr.responseText)
        message = body?.error?.message ?? body?.message ?? message
      } catch {
        // ignore
      }
      reject(new Error(message))
    }

    xhr.onerror = () => reject(new Error('Lỗi mạng khi upload'))
    xhr.ontimeout = () => reject(new Error('Upload timeout'))
    xhr.onabort = () => reject(new Error('Upload bị huỷ'))

    xhr.send(formData)
  })
}

/**
 * Xoá asset trên Cloudinary.
 */
export async function deleteUpload(publicId) {
  const { httpClient } = await import('../http/httpClient')
  return httpClient.delete(`/uploads/${encodeURIComponent(publicId)}`)
}

function buildQueryString(options) {
  const params = new URLSearchParams()
  if (options.scope) params.set('scope', options.scope)
  if (options.publicId) params.set('publicId', options.publicId)
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

/**
 * @typedef {object} UploadResult
 * @property {string} publicId
 * @property {string} url
 * @property {string} secureUrl
 * @property {number} [width]
 * @property {number} [height]
 * @property {string} format
 * @property {number} bytes
 * @property {string} resourceType
 * @property {string} [originalFilename]
 */
