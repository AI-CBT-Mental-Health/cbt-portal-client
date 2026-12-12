/**
 * @file Thời điểm giao bài tập — nhãn "giao lúc nào" cho danh sách bài đã giao.
 *
 * Tham vấn viên giao nhiều bài trong một buổi và quay lại vài ngày sau; nhìn
 * danh sách phải biết **bài nào mới giao, bài nào đã giao từ lâu, bài nào vừa
 * được sửa**. Vì vậy mỗi dòng bài tập hiện:
 *
 *  - giờ giao tuyệt đối (`createdAt`) — mốc để đối chiếu sổ sách;
 *  - nhãn tương đối ("2 giờ trước") — đọc nhanh độ mới;
 *  - giờ sửa gần nhất (`updatedAt`) khi khác lúc giao;
 *  - cờ `isNew` để UI gắn nhãn "Mới giao" cho bài trong 24 giờ đầu.
 *
 * Chỉ là số học thuần trên chuỗi ISO, không React, không phụ thuộc `Intl` của
 * môi trường — test được với mốc thời gian cố định.
 */

/** Bài giao trong khoảng này được coi là "mới giao". */
export const NEW_ASSIGNMENT_WINDOW_MS = 24 * 60 * 60 * 1000

/**
 * Nhãn thời gian tương đối, cùng ngưỡng với `relativeTime` của `core/format`
 * nhưng nhận mốc hiện tại qua tham số để test tất định.
 *
 * @param {string|Date|null|undefined} input
 * @param {number} [now]
 * @returns {string} rỗng khi không có mốc hợp lệ.
 */
export function describeRelativeTime(input, now = Date.now()) {
  if (!input) return ''
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return ''
  const seconds = Math.round((now - date.getTime()) / 1000)
  if (seconds < 0) return 'vừa xong'
  if (seconds < 60) return `${seconds} giây trước`
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} phút trước`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} giờ trước`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days} ngày trước`
  const months = Math.round(days / 30)
  if (months < 12) return `${months} tháng trước`
  return `${Math.round(months / 12)} năm trước`
}

/**
 * Mô tả thời điểm giao / sửa của một bài tập.
 *
 * `updated` chỉ có khi bài đã được sửa **sau** lúc giao (lệch quá 1 phút, vì
 * tạo bài cũng set `updatedAt` bằng `createdAt`).
 *
 * @param {{createdAt?: string|null, updatedAt?: string|null}} exercise
 * @param {number} [now]
 * @returns {{assignedAt: string|null, assignedRelative: string, updatedAt: string|null, updatedRelative: string, isNew: boolean}}
 */
export function describeAssignmentTiming(exercise, now = Date.now()) {
  const assignedRaw = exercise?.createdAt ?? null
  const updatedRaw = exercise?.updatedAt ?? null
  const assigned = assignedRaw ? new Date(assignedRaw) : null
  const validAssigned = assigned && !Number.isNaN(assigned.getTime()) ? assigned : null
  const updated = updatedRaw ? new Date(updatedRaw) : null
  const validUpdated = updated && !Number.isNaN(updated.getTime()) ? updated : null

  const edited =
    validAssigned && validUpdated && validUpdated.getTime() - validAssigned.getTime() > 60_000
      ? validUpdated
      : null

  return {
    assignedAt: validAssigned ? validAssigned.toISOString() : null,
    assignedRelative: describeRelativeTime(validAssigned, now),
    updatedAt: edited ? edited.toISOString() : null,
    updatedRelative: describeRelativeTime(edited, now),
    isNew: Boolean(validAssigned && now - validAssigned.getTime() < NEW_ASSIGNMENT_WINDOW_MS),
  }
}
