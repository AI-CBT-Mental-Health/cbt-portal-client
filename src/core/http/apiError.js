/**
 * @file Chuẩn hoá mọi lỗi từ axios về một shape thống nhất để UI xử lý.
 *
 * Cung cấp các helper `is*()` để check nhanh (network, unauthorized, forbidden, server).
 * Repository / hook không cần nhớ status code cụ thể.
 */
/**
 * @typedef {import('axios').AxiosError} AxiosError
 */
export class ApiError extends Error {
  /** @param {AxiosError} axiosError */
  constructor(axiosError) {
    const status = axiosError.response?.status ?? 0
    const message =
      axiosError.response?.data?.message ?? axiosError.message ?? 'Unknown error'
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = axiosError.code
    this.details = axiosError.response?.data
  }

  /** @returns {boolean} true nếu là lỗi mạng (timeout, DNS, ...). */
  isNetwork() {
    return this.status === 0
  }

  /** @returns {boolean} */
  isUnauthorized() {
    return this.status === 401
  }

  /** @returns {boolean} */
  isForbidden() {
    return this.status === 403
  }

  /** @returns {boolean} */
  isServerError() {
    return this.status >= 500
  }
}
