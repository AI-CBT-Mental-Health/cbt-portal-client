/**
 * @file weeklyAvailability — lịch rảnh hằng tuần của tham vấn viên.
 *
 * Lịch rảnh là MẪU LẶP LẠI theo thứ trong tuần (`{ weekday, startMinute,
 * durationMin }`), không phải từng buổi cụ thể. Lưu mẫu giúp người dùng mở
 * "Thứ 3 hằng tuần 09:00" một lần thay vì phải chọn từng ngày của từng tuần
 * như cách làm trước đây (mỗi ô là một buổi riêng và không bao giờ đủ).
 *
 * Module thuần (không React) để test được và để `AvailabilityTab` chỉ còn lo
 * hiển thị. `weekday` theo `Date.getDay()` (0 = Chủ nhật) — cùng quy ước với
 * mọi chỗ khác trong app.
 */

import { weekDays } from '@/features/schedule/domain/calendarUtils'

/** Thời lượng 1 slot mở — khớp thời lượng buổi mặc định. */
export const SLOT_DURATION_MIN = 50

/** Nhãn thứ theo `Date.getDay()`. */
export const WEEKDAY_LABELS = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7']

/**
 * Chuẩn hoá dữ liệu đọc từ DB (có thể rỗng, hỏng, hoặc do phiên bản cũ ghi).
 *
 * Bỏ mọi slot không hợp lệ thay vì ném lỗi: một dòng JSON hỏng không được làm
 * cả trang hồ sơ trắng.
 *
 * @param {unknown} raw
 * @returns {Array<{weekday: number, startMinute: number, durationMin: number}>}
 */
export function normalizeAvailability(raw) {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const weekday = Number(item.weekday)
    const startMinute = Number(item.startMinute)
    const durationMin = Number(item.durationMin ?? SLOT_DURATION_MIN)
    if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) continue
    if (!Number.isInteger(startMinute) || startMinute < 0 || startMinute > 1439) continue
    if (!Number.isInteger(durationMin) || durationMin < 5 || durationMin > 480) continue
    const key = `${weekday}:${startMinute}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push({ weekday, startMinute, durationMin })
  }
  return out.sort((a, b) => a.weekday - b.weekday || a.startMinute - b.startMinute)
}

/** Id ổn định cho 1 slot — dùng làm khoá React và id kéo thả. */
export function slotId(slot) {
  return `availability-${slot.weekday}-${slot.startMinute}`
}

/**
 * Đổi mẫu tuần thành danh sách "buổi" trên đúng tuần đang xem.
 *
 * `WeekView` chỉ vẽ được mảng session có `scheduledAt`, nên mẫu tuần phải được
 * trải ra ngày cụ thể của tuần hiện tại. Nhờ vậy lịch rảnh dùng CHUNG đúng
 * component của trang lịch hẹn thay vì một lưới nút tự dựng.
 *
 * @param {Array<{weekday: number, startMinute: number, durationMin: number}>} slots
 * @param {Date} weekAnchor - ngày bất kỳ trong tuần cần trải
 */
export function slotsForWeek(slots, weekAnchor) {
  const days = weekDays(weekAnchor)
  return normalizeAvailability(slots).flatMap((slot) => {
    const day = days.find((d) => d.getDay() === slot.weekday)
    // Tuần Thứ 2 → Chủ nhật luôn có đủ 7 thứ, nhưng giữ guard cho an toàn.
    if (!day) return []
    const at = new Date(day)
    at.setHours(Math.floor(slot.startMinute / 60), slot.startMinute % 60, 0, 0)
    return [
      {
        id: slotId(slot),
        title: 'Giờ mở',
        scheduledAt: at.toISOString(),
        duration: slot.durationMin,
        status: 'scheduled',
        type: 'chat',
      },
    ]
  })
}

/** Thêm 1 slot; trả mảng mới (bất biến), bỏ qua nếu đã tồn tại. */
export function addSlot(slots, weekday, hour, durationMin = SLOT_DURATION_MIN) {
  const startMinute = hour * 60
  const current = normalizeAvailability(slots)
  if (current.some((s) => s.weekday === weekday && s.startMinute === startMinute)) return current
  return normalizeAvailability([...current, { weekday, startMinute, durationMin }])
}

/** Xoá slot theo id; trả mảng mới. */
export function removeSlotById(slots, id) {
  return normalizeAvailability(slots).filter((slot) => slotId(slot) !== id)
}

/**
 * Dời slot sang thứ/giờ khác (kéo thả trên lịch).
 *
 * Trả nguyên mảng cũ khi đích đã có slot — tránh 2 slot trùng giờ khi người
 * dùng thả đè lên ô đã mở.
 */
export function moveSlot(slots, id, weekday, hour) {
  const current = normalizeAvailability(slots)
  const moving = current.find((slot) => slotId(slot) === id)
  if (!moving) return current
  const startMinute = hour * 60
  if (current.some((s) => s !== moving && s.weekday === weekday && s.startMinute === startMinute)) {
    return current
  }
  return normalizeAvailability(
    current.map((slot) =>
      slot === moving ? { ...slot, weekday, startMinute } : slot,
    ),
  )
}

/** `{weekday: 2, startMinute: 570}` → `'Thứ 3 · 09:30'`. */
export function describeSlot(slot) {
  const hours = String(Math.floor(slot.startMinute / 60)).padStart(2, '0')
  const minutes = String(slot.startMinute % 60).padStart(2, '0')
  return `${WEEKDAY_LABELS[slot.weekday]} · ${hours}:${minutes}`
}
