/**
 * @file Nhãn hiển thị cho hồ sơ tham vấn viên.
 *
 * Dữ liệu `GET /counselors/:id` trả slug máy đọc (`video`, `chat`, `moderate`)
 * vì đó là khoá dùng chung với bộ matching ở BE. Trang hồ sơ là nơi duy nhất
 * bệnh nhân đọc các giá trị này, nên phải dịch sang tiếng Việt — in nguyên
 * `moderate` hay ISO date ra UI là lỗi craft, không phải lỗi dữ liệu.
 *
 * Pure module: không import React.
 */

import { normalizeSeverity, SEVERITY } from '@/shared/constants/severity'

const SESSION_FORMAT_LABELS = {
  video: 'Video',
  chat: 'Nhắn tin',
  audio: 'Điện thoại',
  'in-person': 'Tại phòng khám',
  // Giá trị mới (tiếng Việt) đã đúng, giữ nguyên khi gặp lại.
  'Trực tuyến': 'Trực tuyến',
  'Tại phòng khám': 'Tại phòng khám',
}

const MODALITY_LABELS = {
  bcbt: 'bCBT',
  ba: 'BA',
  pmr: 'PMR',
  mindfulness: 'Mindfulness',
  imagery: 'Imagery',
  exposure: 'Exposure',
  cbt: 'CBT',
  act: 'ACT',
  dbt: 'DBT',
  emdr: 'EMDR',
  'cbt-i': 'CBT-I',
}

const SEVERITY_LABELS = {
  [SEVERITY.NONE]: 'Không đáng kể',
  [SEVERITY.MILD]: 'Nhẹ',
  [SEVERITY.MODERATE]: 'Trung bình',
  [SEVERITY.MODERATELY_SEVERE]: 'Trung bình – nặng',
  [SEVERITY.SEVERE]: 'Nặng',
}

const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']

/**
 * Dữ liệu cũ nhập tay bằng tiếng Việt có dấu ("Trung bình") trong khi
 * `normalizeSeverity` chỉ so khớp không dấu — nên tra thêm bản đã bỏ dấu.
 */
const VIETNAMESE_SEVERITY = {
  khong: SEVERITY.NONE,
  'khong dang ke': SEVERITY.NONE,
  'nhe toi thieu': SEVERITY.MILD,
  nhe: SEVERITY.MILD,
  'trung binh': SEVERITY.MODERATE,
  'trung binh nang': SEVERITY.MODERATELY_SEVERE,
  'tb nang': SEVERITY.MODERATELY_SEVERE,
  'vua nang': SEVERITY.MODERATELY_SEVERE,
  nang: SEVERITY.SEVERE,
}

function stripDiacritics(value) {
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[\s_-]+/g, ' ')
    .trim()
}

/** `['video','chat']` → `'Video · Nhắn tin'`. */
export function formatSessionFormats(formats) {
  if (!Array.isArray(formats)) return ''
  return formats
    .filter(Boolean)
    .map((format) => SESSION_FORMAT_LABELS[format] ?? format)
    .join(' · ')
}

/** `['mindfulness','bCBT']` → `['Mindfulness','bCBT']` (giữ đúng chữ hoa chuyên ngành). */
export function formatModalities(modalities) {
  if (!Array.isArray(modalities)) return []
  return modalities
    .filter(Boolean)
    .map((modality) => MODALITY_LABELS[String(modality).toLowerCase().trim()] ?? modality)
}

/**
 * Mức độ ca nặng nhất tham vấn viên nhận điều trị.
 *
 * @param {string|null|undefined} value - `'moderate'`, `'moderately-severe'`, `'Trung bình'`…
 * @returns {string|null} `null` khi chưa khai báo.
 */
export function formatMaxSeverity(value) {
  if (!value) return null
  const severity = VIETNAMESE_SEVERITY[stripDiacritics(value)] ?? normalizeSeverity(value)
  return SEVERITY_LABELS[severity] ?? null
}

/**
 * Lịch trống kế tiếp.
 *
 * BE trả ISO datetime; hiển thị `Thứ Ba, 04/11 · 15:30`. Nếu giá trị đã là
 * chuỗi người đọc được (dữ liệu cũ) thì giữ nguyên thay vì làm rỗng.
 *
 * @param {string|null|undefined} value
 * @returns {string|null}
 */
export function formatNextAvailable(value) {
  if (!value) return null
  // Chỉ đọc chuỗi ISO. `new Date('Thứ Hai, 10/11')` không ném lỗi mà hiểu
  // thành 11/10 — im lặng đổi ngày, tệ hơn là in nguyên chuỗi gốc.
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(value))) return String(value)

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)

  const weekday = WEEKDAYS[date.getDay()]
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')

  return `${weekday}, ${day}/${month} · ${hours}:${minutes}`
}
