/**
 * @file severity — mức độ triệu chứng của một bản nháp đánh giá 5P.
 *
 * VÌ SAO CẦN FILE NÀY:
 * Server sinh `severity` trong bản nháp 5P (từ câu chuyện của người dùng), và
 * dữ liệu JSON có thể viết bằng GẠCH NGANG (`"moderately-severe"`) trong khi
 * code so sánh bằng GẠCH DƯỚI (`"moderately_severe"`). Hai chuỗi khác nhau nên
 * mọi phép so sánh trực tiếp đều trả về `false` — bệnh nhân mức vừa–nặng bị xếp
 * nhầm hạng, bộ lọc "Cần lưu ý" rỗng, cảnh báo an toàn không hiện. Đây là loại
 * bug âm thầm nguy hiểm với ứng dụng sức khoẻ tâm thần nên gom toàn bộ quy tắc
 * vào 1 chỗ.
 *
 * Dùng `normalizeSeverity()` ở mọi nơi đọc `severity` từ dữ liệu.
 *
 * Pure module: không import React.
 */

/** Mức độ chuẩn, dùng GẠCH DƯỚI. */
export const SEVERITY = Object.freeze({
  NONE: 'none',
  MILD: 'mild',
  MODERATE: 'moderate',
  MODERATELY_SEVERE: 'moderately_severe',
  SEVERE: 'severe',
  UNKNOWN: 'unknown',
})

/** Thứ tự nghiêm trọng tăng dần — dùng để sort danh sách bệnh nhân. */
export const SEVERITY_RANK = Object.freeze({
  severe: 0,
  moderately_severe: 1,
  moderate: 2,
  mild: 3,
  none: 4,
  unknown: 5,
})

/**
 * Chuẩn hoá chuỗi mức độ về dạng GẠCH DƯỚI.
 *
 * @param {string|null|undefined} value
 * @returns {'none'|'mild'|'moderate'|'moderately_severe'|'severe'|'unknown'}
 */
export function normalizeSeverity(value) {
  if (!value) return SEVERITY.UNKNOWN
  const raw = String(value).trim().toLowerCase()
  // `replace(/[\s-]+/g, '_')` không xoá dấu tiếng Việt, nên "TB nặng" → "tb_nặng".
  const key = raw.replace(/[\s-]+/g, '_')
  if (key in SEVERITY_RANK) return key
  // Đồng nghĩa tiếng Việt / viết tắt từng xuất hiện trong dữ liệu cũ.
  // Ghi cả dạng có dấu và không dấu vì `toLowerCase()` KHÔNG bỏ dấu tiếng Việt.
  const aliases = {
    trung_binh: SEVERITY.MODERATE,
    nhe: SEVERITY.MILD,
    khong: SEVERITY.NONE,
    trung_binh_nang: SEVERITY.MODERATELY_SEVERE,
    tb_nang: SEVERITY.MODERATELY_SEVERE,
    tb_nặng: SEVERITY.MODERATELY_SEVERE,
    vua_nang: SEVERITY.MODERATELY_SEVERE,
    vừa_nặng: SEVERITY.MODERATELY_SEVERE,
    nang: SEVERITY.SEVERE,
    nặng: SEVERITY.SEVERE,
    mod_severe: SEVERITY.MODERATELY_SEVERE,
  }
  return aliases[key] || SEVERITY.UNKNOWN
}

/**
 * Mức độ đáng tin cậy nhất của một người dùng từ trường `severity` đã lưu.
 *
 * @param {{severity?: string}} client
 * @returns {string}
 */
export function clientSeverity(client) {
  return normalizeSeverity(client?.severity)
}

/**
 * Mức độ có cần can thiệp an toàn tích cực ở mỗi buổi không.
 *
 * @param {{severity?: string}} client
 * @returns {boolean}
 */
export function needsSafetyWatch(client) {
  const s = clientSeverity(client)
  return s === SEVERITY.SEVERE || s === SEVERITY.MODERATELY_SEVERE
}
