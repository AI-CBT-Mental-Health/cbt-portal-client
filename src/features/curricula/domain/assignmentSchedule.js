/**
 * @file Lịch bài tập — quy đổi bài đã giao thành mốc thời gian trên lịch.
 *
 * Bài **có hạn nộp** nằm ở ngày hạn (23:59 giờ Việt Nam). Bài **không có hạn**
 * vẫn phải thấy trên lịch: dùng đúng ngày giờ tham vấn viên giao bài
 * (`createdAt`, cột `NOT NULL` trong `exercises`) để người bệnh biết bài nào
 * được giao hôm nào thay vì bị tách khỏi lịch.
 *
 * Số học thuần trên chuỗi ISO + `Date`, không React — test được tất định.
    10| */
import { withoutBookPages } from './bookDisplay'

import { formatDate } from '@/core/format'

/** Trạng thái người bệnh đã nộp bài. */
const SUBMITTED_STATUSES = new Set(['submitted', 'graded'])

/** Bài đã nộp hoặc đã chấm. */
export const submitted = (item) => SUBMITTED_STATUSES.has(item.status)

/** Nhãn trạng thái ngắn cho chip trên lịch. */
export const stateLabel = (item) => {
  if (item.status === 'revision_requested') return 'Cần nộp lại'
  return submitted(item) ? (item.status === 'graded' ? 'Đã chấm' : 'Đã nộp') : 'Chưa nộp'
}

/** Nhãn mốc: bài có hạn hiện ở ngày hạn, bài không hạn hiện ở ngày giao. */
export const KIND_LABEL = { due: 'Hạn nộp', assigned: 'Giao bài' }

/**
 * Ngày theo giờ địa phương dạng `YYYY-MM-DD`.
 *
 * `createdAt` của BE là chuỗi ISO UTC; đọc qua `Date` để mốc rơi đúng ô ngày
 * mà người dùng thấy, không cắt chuỗi (cắt thẳng chuỗi UTC sẽ lệch ngày).
 */
export function localDay(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/**
 * Mốc đặt bài lên lịch.
 *
 * @returns {{day: string, scheduledAt: string, kind: 'due'|'assigned'}}
 */
export function scheduleOf(item) {
  if (item.dueDate) {
    const due = String(item.dueDate).slice(0, 10)
    return { day: due, scheduledAt: `${due}T23:59:00+07:00`, kind: 'due' }
  }
  const assignedAt = new Date(item.createdAt)
  return { day: localDay(assignedAt), scheduledAt: assignedAt.toISOString(), kind: 'assigned' }
}

/** Bài tập + mốc lịch + nhãn hiển thị, sẵn sàng cho mọi chế độ xem. */
export function toCalendarEvent(item) {
  const schedule = scheduleOf(item)
  const label = withoutBookPages(item.title)
  const state = stateLabel(item)
  return {
    ...item,
    ...schedule,
    label,
    stateLabel: state,
    title: `${label} · ${state}`,
    status: submitted(item) ? 'completed' : 'scheduled',
    /**
     * Khung lịch (`SessionEvent`) in `timeLabel` thay cho khoảng giờ. Bài tập
     * không phải cuộc hẹn nên không có "23:59–00:29"; chỉ cần biết mốc này là
     * hạn nộp hay ngày giao bài.
     */
    timeLabel: schedule.kind === 'due' ? 'Hạn 23:59' : 'Giao bài',
    statusLabel: state,
  }
}

/** Gom bài theo ngày, mỗi ngày đã sắp xếp theo giờ. */
export function groupByDay(events) {
  const map = new Map()
  for (const event of events) {
    if (!map.has(event.day)) map.set(event.day, [])
    map.get(event.day).push(event)
  }
  for (const items of map.values()) {
    items.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  }
  return map
}

/** `2026-12-12` → `12/12/2026` để dòng danh sách đọc theo thứ tự Việt Nam. */
export const dayLabel = (day) => formatDate(`${day}T12:00:00`)
