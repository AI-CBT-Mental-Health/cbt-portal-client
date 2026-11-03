export function parseCurrencyInput(value) {
  const digits = String(value).replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

/**
 * Bỏ hậu tố rác của dữ liệu cũ.
 *
 * KHÔNG `.trim()` ở đây: hàm này được dùng làm `value` của controlled
 * input, nên trim khiến dấu cách ở cuối bị xoá mỗi lần React render lại —
 * người dùng không thể gõ được khoảng trắng giữa hai từ. Việc trim dẫn
 * về trục (khi lưu) thuộc về `saveSection` trong `TherapistProfilePage`.
 */
export function sanitizeLegacyText(value) {
  return String(value ?? '').replace(/asdasd/gi, '')
}

export function sanitizeLegacyList(value) {
  const items = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : []
  return items.map((item) => sanitizeLegacyText(item).trim()).filter(Boolean)
}
