/**
 * @file AppError — domain error chuẩn hoá từ axios/fetch/network. UI chỉ cần
 * đọc `error.message` (đã được i18n-friendly) để hiển thị cho user.
 */

/**
 * @typedef {'validation'|'auth'|'forbidden'|'not_found'|'conflict'|'server'|'network'|'unknown'} ErrorKind
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {{ kind?: ErrorKind, status?: number, cause?: unknown, fieldErrors?: Record<string, string> }} [opts]
   */
  constructor(message, opts = {}) {
    super(message)
    this.name = 'AppError'
    this.kind = opts.kind || 'unknown'
    this.status = opts.status
    this.cause = opts.cause
    this.fieldErrors = opts.fieldErrors
  }
}

/**
 * Normalize error bất kỳ (axios, fetch, AppError, Error) → AppError.
 * UI components chỉ cần instanceof AppError để lấy message + fieldErrors.
 *
 * @param {unknown} err
 * @returns {AppError}
 */
export function toAppError(err) {
  if (err instanceof AppError) return err
  if (err instanceof Error) {
    // axios error shape: { response: { status, data }, message }
    const status = /** @type {any} */ (err).response?.status
    const data = /** @type {any} */ (err).response?.data
    if (status) {
      const kind = mapStatusToKind(status)
      const message = data?.message || err.message || 'Đã xảy ra lỗi'
      const fieldErrors = data?.fieldErrors || undefined
      return new AppError(message, { kind, status, cause: err, fieldErrors })
    }
    if (err.message === 'Network Error' || err.message?.includes('fetch')) {
      return new AppError('Không có kết nối mạng', { kind: 'network', cause: err })
    }
    return new AppError(err.message, { kind: 'unknown', cause: err })
  }
  return new AppError('Đã xảy ra lỗi không xác định', { kind: 'unknown', cause: err })
}

/**
 * @param {number} status
 * @returns {ErrorKind}
 */
function mapStatusToKind(status) {
  if (status === 400) return 'validation'
  if (status === 401) return 'auth'
  if (status === 403) return 'forbidden'
  if (status === 404) return 'not_found'
  if (status === 409) return 'conflict'
  if (status >= 500) return 'server'
  return 'unknown'
}