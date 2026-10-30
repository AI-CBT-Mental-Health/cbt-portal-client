/**
 * @file Mood domain — thang 1-5 ở UI, quy đổi từ/đến thang 0-10 của BE.
 *
 * BE lưu `MoodLog.mood` 0-10; UI dùng 5 mức vì dễ chọn hơn 11 mức. Quy đổi
 * phải thống nhất khi ra khỏi DB, không thì bác sĩ đọc "mood 3/10" trong khi
 * bệnh nhân đã chọn mức trung bình (xem `useCreateMoodLog`).
 */

/** `light`/`deep` là hai đầu gradient của bloom và chấm màu trong lịch sử. */
export const MOODS = Object.freeze([
  { value: 1, label: 'Rất tệ', emoji: '😢', light: '#fecaca', deep: '#ef4444' },
  { value: 2, label: 'Tệ', emoji: '😔', light: '#fed7aa', deep: '#f97316' },
  { value: 3, label: 'Bình thường', emoji: '😐', light: '#fef08a', deep: '#eab308' },
  { value: 4, label: 'Tốt', emoji: '🙂', light: '#bbf7d0', deep: '#22c55e' },
  { value: 5, label: 'Rất tốt', emoji: '😄', light: '#99f6e4', deep: '#14b8a6' },
])

/** Màu khi chưa chọn gì: trung tính để bloom không "gợi ý" một cảm xúc. */
export const NEUTRAL_TONE = Object.freeze({ light: '#f1f5f9', deep: '#94a3b8' })

const WEEKDAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const WEEKDAY_LONG = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy']

/**
 * 1-5 của UI → số nguyên 0-10 của BE (cột `int`, nên không gửi 2.5/7.5).
 * Kết quả: 0, 3, 5, 8, 10 — `toMoodValue` đọc ngược lại đúng từng mức.
 */
export function toBackendMood(value) {
  return Math.round((Number(value) - 1) * 2.5)
}

/** 0-10 của BE → 1-5 của UI (làm tròn về mức gần nhất, đối ngược `toBackendMood`). */
export function toMoodValue(raw) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return 3
  return Math.min(5, Math.max(1, Math.round(n / 2.5) + 1))
}

export function moodOf(value) {
  return MOODS[toMoodValue(value) - 1]
}

export function toIsoDay(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** `loggedOn` là cột DATE nên BE trả `YYYY-MM-DD`; cắt phòng khi có phần giờ. */
export function dayKey(value) {
  return String(value ?? '').slice(0, 10)
}

function daysBefore(now, n) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - n)
}

export function formatShortDate(value, now = new Date()) {
  const iso = dayKey(value)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  if (iso === toIsoDay(now)) return 'Hôm nay'
  if (iso === toIsoDay(daysBefore(now, 1))) return 'Hôm qua'
  return `${d}/${m}/${y}`
}

export function formatFullDate(value) {
  const iso = dayKey(value)
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d} tháng ${m}, ${y}`
}

/** Mỗi ngày giữ mức của log đầu tiên gặp (BE trả mới nhất trước). */
function moodByDay(logs) {
  const map = new Map()
  for (const log of logs) {
    const key = dayKey(log.loggedOn)
    if (key && !map.has(key)) map.set(key, toMoodValue(log.mood))
  }
  return map
}

export function countLoggedDays(logs) {
  return moodByDay(logs).size
}

/**
 * Số ngày ghi liên tiếp tính ngược từ hôm nay. Nếu hôm nay chưa ghi thì tính
 * từ hôm qua — chuỗi chưa đứt cho tới hết ngày hôm nay.
 */
export function computeStreak(logs, now = new Date()) {
  const days = moodByDay(logs)
  let offset = days.has(toIsoDay(now)) ? 0 : 1
  let count = 0
  while (days.has(toIsoDay(daysBefore(now, offset)))) {
    count += 1
    offset += 1
  }
  return count
}

/** `count` ngày gần nhất, cũ → mới; `value` là null khi ngày đó chưa ghi. */
export function recentDays(logs, count = 7, now = new Date()) {
  const days = moodByDay(logs)
  return Array.from({ length: count }, (_, i) => {
    const date = daysBefore(now, count - 1 - i)
    const iso = toIsoDay(date)
    return {
      iso,
      weekday: WEEKDAY_SHORT[date.getDay()],
      weekdayLong: WEEKDAY_LONG[date.getDay()],
      dayMonth: `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`,
      isToday: i === count - 1,
      value: days.get(iso) ?? null,
    }
  })
}
