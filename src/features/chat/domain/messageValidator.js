/**
 * Chat message validation.
 *
 * ADR-002 §F Q5: 4000 chars max, 2000 warn threshold.
 *
 * Plain JS (khong dung TypeScript) de FE co the import truc tiep ma khong
 * can qua build step. JSDoc chi de IDE goi y.
 */

/** @typedef {{ valid: boolean, error?: string, warn?: boolean }} ValidationResult */

export const MAX_MESSAGE_BODY_LENGTH = 4000
export const MESSAGE_LENGTH_WARN_THRESHOLD = 2000

/**
 * @param {string} body
 * @returns {ValidationResult}
 */
export function validateMessageBody(body) {
  if (!body || !body.trim()) {
    return { valid: false, error: 'Tin nhắn rỗng' }
  }
  if (body.length > MAX_MESSAGE_BODY_LENGTH) {
    return { valid: false, error: `Tin nhắn quá dài (tối đa ${MAX_MESSAGE_BODY_LENGTH} ký tự)` }
  }
  if (body.length > MESSAGE_LENGTH_WARN_THRESHOLD) {
    return { valid: true, warn: true }
  }
  return { valid: true }
}
