/**
 * @file roadmap — buổi hiện tại của một chương trình trị liệu.
 *
 * BE mới ghi `enrollment.progress` (0-100), chưa có submission theo từng buổi,
 * nên số buổi đã xong được suy ra từ phần trăm đó. Dùng chỉ số mảng thay vì
 * `session.number` để không phụ thuộc vào việc số buổi bắt đầu từ 1.
 */

/**
 * @param {Array<object>} sessions danh sách buổi theo thứ tự học
 * @param {number | null | undefined} progress phần trăm 0-100
 * @returns {{
 *   total: number,
 *   percent: number,
 *   completedCount: number,
 *   current: object | null,
 *   isComplete: boolean,
 * }}
 */
export function roadmapState(sessions, progress) {
  const list = Array.isArray(sessions) ? sessions : []
  const total = list.length
  const numeric = Number(progress)
  const percent = Number.isFinite(numeric) ? Math.min(100, Math.max(0, Math.round(numeric))) : 0
  const completedCount = Math.min(total, Math.round((percent / 100) * total))
  const isComplete = total > 0 && completedCount >= total

  return {
    total,
    percent,
    completedCount,
    current: isComplete ? null : (list[completedCount] ?? null),
    isComplete,
  }
}
