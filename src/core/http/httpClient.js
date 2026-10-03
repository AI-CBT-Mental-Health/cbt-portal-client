import axios from 'axios'

import { env, useMock } from '../config/env'
import { getCurrentUser } from '@/data/mockAuth'
import { mockApiAdapter } from './mockApiAdapter'
import { toAppError } from '../errors/AppError'

/**
 * @file httpClient — axios instance với interceptors.
 *
 * - Auth header tự động gắn từ mockAuth (sau này đổi sang Firebase idToken).
 * - Response interceptor convert lỗi axios → AppError.
 * - Nếu VITE_USE_MOCK=true, mọi request bị adapter chặn và trả về mock data
 *   từ public/data/*.json (single source of truth qua mockApiAdapter).
 */

export const httpClient = axios.create({
  baseURL: env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor: gắn auth header nếu có user
httpClient.interceptors.request.use((config) => {
  const user = getCurrentUser()
  if (user) {
    config.headers = config.headers || {}
    config.headers['X-Mock-User'] = user.email
  }
  return config
})

// Response interceptor: unwrap data, normalize errors
httpClient.interceptors.response.use(
  (resp) => resp.data,
  (err) => Promise.reject(toAppError(err)),
)

/**
 * Fetch wrapper — dùng cho các call không qua axios (mock mode shortcut).
 *
 * @param {string} resource — tên resource trong /data/{resource}.json
 * @param {object} [opts]
 * @param {'GET'|'POST'|'PUT'|'PATCH'|'DELETE'} [opts.method='GET']
 * @param {object} [opts.body]
 * @returns {Promise<any>}
 */
export async function apiFetch(resource, opts = {}) {
  if (useMock) {
    return mockApiAdapter(resource, opts)
  }
  const method = opts.method || 'GET'
  const cfg = { method, url: `/${resource}`, data: opts.body }
  return httpClient.request(cfg)
}