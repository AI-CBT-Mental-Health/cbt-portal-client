/**
 * @file Axios instance DUY NHẤT cho toàn app, đặt tại `src/core/http/`.
 *
 * Quy tắc:
 * - Request interceptor tự đính `Authorization: Bearer <token>` từ `useAuthStore`.
 * - Response interceptor chuẩn hoá mọi lỗi về `ApiError` (xem `./apiError.js`).
 * - Component KHÔNG gọi trực tiếp `httpClient`. Phải qua Repository trong feature.
 *
 * Nếu cần thêm header mặc định (VD: ngôn ngữ, tenant, ...), thêm tại đây một chỗ duy nhất.
 */
import axios from 'axios'

import { ApiError } from './apiError'

import { env } from '@/core/config/env'
import { useAuthStore } from '@/stores/useAuthStore'


export const httpClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  timeout: 15_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

httpClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

httpClient.interceptors.response.use(
  (res) => res,
  (err) => Promise.reject(new ApiError(err)),
)
