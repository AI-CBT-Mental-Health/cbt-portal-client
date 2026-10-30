/**
 * @file countdown — đếm ngược tới một buổi hẹn bằng đơn vị lớn nhất còn có nghĩa.
 *
 * Chọn đơn vị thay vì hiện "2 ngày 3 giờ 15 phút": một con số lớn đọc được
 * trong nháy mắt, phần chi tiết đã có ở dòng ngày giờ bên cạnh.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/**
 * @param {string | number | Date | null | undefined} target thời điểm buổi hẹn
 * @param {number} [now] epoch ms, mặc định hiện tại
 * @returns {{ started: boolean, value: number, unit: 'phút' | 'giờ' | 'ngày' | '', tone: 'soon' | 'later' } | null}
 *   null khi `target` trống hoặc không phải ngày hợp lệ.
 */
export function countdownTo(target, now = Date.now()) {
  if (!target) return null
  const at = new Date(target).getTime()
  if (!Number.isFinite(at)) return null

  const diff = at - now
  if (diff <= 0) return { started: true, value: 0, unit: '', tone: 'soon' }

  const minutes = Math.ceil(diff / MINUTE)
  if (minutes < 60) return { started: false, value: minutes, unit: 'phút', tone: 'soon' }
  if (diff < DAY) {
    return {
      started: false,
      value: Math.max(1, Math.floor(diff / HOUR)),
      unit: 'giờ',
      tone: 'soon',
    }
  }
  return { started: false, value: Math.floor(diff / DAY), unit: 'ngày', tone: 'later' }
}
