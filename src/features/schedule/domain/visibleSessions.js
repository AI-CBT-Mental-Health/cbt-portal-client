/**
 * @file visibleSessions — phạm vi session hiển thị theo view của lịch.
 *
 * Hàm thuần (pure) để test được độc lập với React. Mỗi view có một phạm vi
 * khác nhau và phạm vi phải KHỚP CHÍNH XÁC với phần lưới mà view đó render —
 * lệch một ngày là dữ liệu biến mất khỏi lịch (bug "Tuần trống, Tháng có").
 *
 * Quy tắc chung: mọi mốc đều truncate về 00:00. Lý do: `addDays` giữ nguyên
 * giờ của Date đầu vào, nên nếu không truncate thì buổi sáng (09:00) của ngày
 * cuối khoảng sẽ bị loại khi mốc kết thúc mang giờ hiện tại (vd 18:20).
 */

import {
  addDays,
  monthGrid,
  startOfDay,
  startOfWeek,
} from '@/features/schedule/domain/calendarUtils'

/**
 * Khoảng thời gian hiển thị của 1 view.
 *
 * @typedef {object} ViewRange
 * @property {Date} start - mốc đầu (00:00:00.000)
 * @property {Date} end - mốc cuối (00:00:00.000), exclusive
 */

/**
 * Tính khoảng thời gian hiển thị của 1 view.
 *
 *  - `week`: đúng 7 ngày của lưới tuần (thứ Hai → Chủ nhật), khớp `weekDays()`.
 *  - `day`:  đúng 1 ngày, khớp `DayView`.
 *  - `month`: lưới 6×7 tuần quanh tháng, khớp `monthGrid()`.
 *  - `list`:  cửa sổ rộng, không gắn với lưới nào.
 *
 * @param {Date|string} date - ngày đang xem
 * @param {'week'|'day'|'month'|'list'} view
 * @returns {ViewRange}
 */
export function viewRange(date, view) {
  if (view === 'week') {
    const start = startOfWeek(date)
    return { start, end: addDays(start, 7) }
  }
  if (view === 'day') {
    const start = startOfDay(date)
    return { start, end: addDays(start, 1) }
  }
  if (view === 'month') {
    const start = monthGrid(date)[0]
    return { start, end: addDays(start, 42) }
  }
  return { start: startOfDay(addDays(date, -30)), end: startOfDay(addDays(date, 90)) }
}

/**
 * Lọc session theo khoảng thời gian của view.
 *
 * Mốc `end` là **đầu** ngày kết thúc (exclusive) — dùng `>=` / `<` để không
 * trùng với view kế tiếp.
 *
 * @param {object[]} sessions
 * @param {Date|string} date
 * @param {'week'|'day'|'month'|'list'} view
 * @returns {object[]}
 */
export function visibleSessions(sessions, date, view) {
  const { start, end } = viewRange(date, view)
  return (sessions || []).filter((s) => {
    const ts = new Date(s.scheduledAt).getTime()
    return ts >= start.getTime() && ts < end.getTime()
  })
}
