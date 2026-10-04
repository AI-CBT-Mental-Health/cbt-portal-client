/**
 * @file calendarUtils — pure date helpers.
 *
 * Pure functions, không phụ thuộc date-fns hay locale. Dùng Date object thuần.
 * Trả về Date mới (immutable pattern).
 */

const MS_PER_DAY = 86400000

/**
 * Truncate Date to start of day (00:00:00.000).
 * @param {Date|string|number} d
 * @returns {Date}
 */
export function startOfDay(d) {
  const date = new Date(d)
  date.setHours(0, 0, 0, 0)
  return date
}

/**
 * Truncate Date to start of month.
 */
export function startOfMonth(d) {
  const date = startOfDay(d)
  date.setDate(1)
  return date
}

/**
 * Truncate Date to Monday (week start, Asia locale).
 */
export function startOfWeek(d) {
  const date = startOfDay(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day // shift to Monday
  date.setDate(date.getDate() + diff)
  return date
}

/**
 * Add days, return new Date.
 */
export function addDays(d, n) {
  const date = new Date(d)
  date.setDate(date.getDate() + n)
  return date
}

/**
 * Add months, return new Date.
 */
export function addMonths(d, n) {
  const date = new Date(d)
  date.setMonth(date.getMonth() + n)
  return date
}

/**
 * Add weeks, return new Date.
 */
export function addWeeks(d, n) {
  return addDays(d, n * 7)
}

/**
 * Number of days between two dates (a - b), ignoring time.
 */
export function dayDiff(a, b) {
  const a1 = startOfDay(a).getTime()
  const b1 = startOfDay(b).getTime()
  return Math.round((a1 - b1) / MS_PER_DAY)
}

/**
 * Number of minutes between two Dates.
 */
export function minuteDiff(a, b) {
  return Math.round((new Date(a).getTime() - new Date(b).getTime()) / 60000)
}

/**
 * Generate 6×7 grid of dates for the month containing d.
 * Always starts on Monday (week = Monday-Sunday).
 * @param {Date|string} d
 * @returns {Date[]} 42 dates
 */
export function monthGrid(d) {
  const monthStart = startOfMonth(d)
  const gridStart = startOfWeek(monthStart)
  return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
}

/**
 * Generate 7 dates for the week containing d.
 * @param {Date|string} d
 * @returns {Date[]} 7 dates starting Monday
 */
export function weekDays(d) {
  const weekStart = startOfWeek(d)
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

/**
 * Check if two dates are same calendar day.
 */
export function isSameDay(a, b) {
  const da = new Date(a)
  const db = new Date(b)
  return (
    da.getFullYear() === db.getFullYear() &&
    da.getMonth() === db.getMonth() &&
    da.getDate() === db.getDate()
  )
}

/**
 * Check if a is in same month as b.
 */
export function isSameMonth(a, b) {
  const da = new Date(a)
  const db = new Date(b)
  return da.getFullYear() === db.getFullYear() && da.getMonth() === db.getMonth()
}

/**
 * Get hour (0-23) from date.
 */
export function getHour(d) {
  return new Date(d).getHours()
}

/**
 * Get minutes (0-59) from date.
 */
export function getMinute(d) {
  return new Date(d).getMinutes()
}

/**
 * Get day-of-week (0=Sun, 1=Mon, ..., 6=Sat).
 */
export function getDayOfWeek(d) {
  return new Date(d).getDay()
}

/**
 * Get ISO day code (MO, TU, WE, TH, FR, SA, SU) from Date.
 */
export function getIsoDayCode(d) {
  const days = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  return days[new Date(d).getDay()]
}

/**
 * Combine date and time (HH:MM string) → Date.
 */
export function setTimeOfDay(d, timeStr) {
  const [h, m] = timeStr.split(':').map(Number)
  const date = new Date(d)
  date.setHours(h || 0, m || 0, 0, 0)
  return date
}

/**
 * Format date as YYYY-MM-DD.
 */
export function formatISODate(d) {
  const date = new Date(d)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * Format date as HH:MM.
 */
export function formatTime(d) {
  const date = new Date(d)
  const h = String(date.getHours()).padStart(2, '0')
  const m = String(date.getMinutes()).padStart(2, '0')
  return `${h}:${m}`
}

/**
 * Format Vietnamese: "Thứ 2, 9 tháng 10, 2026".
 */
export function formatVietnamese(d) {
  const date = new Date(d)
  const days = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
  return `${days[date.getDay()]}, ${date.getDate()} tháng ${date.getMonth() + 1}, ${date.getFullYear()}`
}

/**
 * Format week range: "Tuần 5-11/10/2026".
 */
export function formatWeekRange(d) {
  const weekStart = startOfWeek(d)
  const weekEnd = addDays(weekStart, 6)
  return `Tuần ${weekStart.getDate()}-${weekEnd.getDate()}/${weekEnd.getMonth() + 1}/${weekEnd.getFullYear()}`
}

/**
 * Format month range: "Tháng 10/2026".
 */
export function formatMonthRange(d) {
  const date = new Date(d)
  return `Tháng ${date.getMonth() + 1}/${date.getFullYear()}`
}