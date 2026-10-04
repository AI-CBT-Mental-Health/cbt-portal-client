/**
 * @file severity — mức độ trầm cảm theo thang PHQ-9 (0–27).
 *
 * VÌ SAO CẦN FILE NÀY:
 * Dữ liệu mock trong `public/data/*.json` viết mức độ bằng GẠCH NGANG
 * (`"moderately-severe"`), trong khi module chấm điểm `features/phq9/domain/scoring.js`
 * sinh ra GẠCH DƯỚI (`"moderately_severe"`). Hai chuỗi khác nhau nên mọi phép so
 * sánh kiểu `severity === 'moderately_severe'` với dữ liệu JSON đều trả về
 * `false` — bệnh nhân mức vừa–nặng bị xếp nhầm hạng, bộ lọc "Cần lưu ý" rỗng,
 * cảnh báo an toàn không hiện. Đây là loại bug âm thầm nguy hiểm với ứng dụng
 * sức khoẻ tâm thần nên gom toàn bộ quy tắc vào 1 chỗ.
 *
 * Dùng `normalizeSeverity()` ở mọi nơi đọc `severity` từ dữ liệu.
 *
 * Pure module: không import React.
 */

/** Ngưỡng PHQ-9 chuẩn (Kroenke et al., 2001). */
export const PHQ9_THRESHOLDS = Object.freeze({
  none: 0,
  mild: 5,
  moderate: 10,
  moderately_severe: 15,
  severe: 20,
})

/** Mức độ chuẩn, dùng GẠCH DƯỚI (khớp output của `scoring.js`). */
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
 * Mức độ lấy từ điểm PHQ-9 (không phụ thuộc trường `severity` trong dữ liệu).
 *
 * @param {number|null|undefined} score
 * @returns {string}
 */
export function severityFromScore(score) {
  // `Number(null)` = 0 và `Number('')` = 0 — nếu không chặn trước, bệnh nhân chưa
  // làm đánh giá sẽ bị xếp "không trầm cảm" thay vì "chưa biết".
  if (score == null || score === '') return SEVERITY.UNKNOWN
  const n = Number(score)
  if (!Number.isFinite(n)) return SEVERITY.UNKNOWN
  if (n >= PHQ9_THRESHOLDS.severe) return SEVERITY.SEVERE
  if (n >= PHQ9_THRESHOLDS.moderately_severe) return SEVERITY.MODERATELY_SEVERE
  if (n >= PHQ9_THRESHOLDS.moderate) return SEVERITY.MODERATE
  if (n >= PHQ9_THRESHOLDS.mild) return SEVERITY.MILD
  return SEVERITY.NONE
}

/**
 * Mức độ đáng tin cậy nhất: ưu tiên `severity` đã chuẩn hoá, nhưng nếu nó
 * không khớp với điểm PHQ-9 thì lấy theo điểm.
 *
 * Lý do: `clients.json` có bản ghi `phq9Score: 14` nhưng
 * `severity: "moderately-severe"` — 14 điểm theo thang chuẩn là "trung bình".
 * Tham vấn viên cần nhìn thấy mức độ đúng để quyết định can thiệp, nên số điểm
 * (đo bằng công cụ) được ưu tiên hơn nhãn nhập tay.
 *
 * @param {{severity?: string, phq9Score?: number}} client
 * @returns {string}
 */
export function clientSeverity(client) {
  const fromScore = severityFromScore(client?.phq9Score)
  if (fromScore !== SEVERITY.UNKNOWN) return fromScore
  return normalizeSeverity(client?.severity)
}

/**
 * Mức độ có cần can thiệp an toàn tích cực ở mỗi buổi không.
 *
 * @param {{severity?: string, phq9Score?: number}} client
 * @returns {boolean}
 */
export function needsSafetyWatch(client) {
  const s = clientSeverity(client)
  return s === SEVERITY.SEVERE || s === SEVERITY.MODERATELY_SEVERE
}
