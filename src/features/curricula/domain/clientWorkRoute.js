/**
 * @file clientWorkRoute — đường dẫn tới trang **làm bài** riêng của client.
 *
 * Trang làm bài (`ClientAssignmentWorkPage`) không biết người dùng tới từ đâu;
 * link mở nó phải mang theo vị trí xuất phát (`from`) để nút "Quay lại" trả về
 * **đúng tab, đúng chế độ lịch, đúng ngày, đúng trang** thay vì rơi về danh
 * sách mặc định.
 *
 * Tách khỏi component vì `react-refresh/only-export-components`: file component
 * chỉ được export component, hàm dựng URL dùng chung phải nằm riêng.
 */

/**
 * @param {{ id: string }} exercise
 * @param {string} [from] - vị trí hiện tại (`pathname + search`) để quay lại
 * @returns {string}
 */
export function workHrefOf(exercise, from) {
  const base = `/client/assignments/${encodeURIComponent(exercise.id)}/work`
  return from ? `${base}?from=${encodeURIComponent(from)}` : base
}

/** Đường quay lại của trang làm bài. */
export function backHrefOf({ from = '', courseId = '', sessionNumber = '' } = {}) {
  // `?from=` không có trên URL thì `searchParams.get` trả `null`, không phải
  // `undefined` — default parameter không bắt được, nên phải chuẩn hoá ở đây.
  const origin = from ?? ''
  const internal = origin.startsWith('/') && !origin.startsWith('//')
  if (internal) return origin
  if (courseId) {
    return `/client/sessions/courses/${encodeURIComponent(courseId)}/workspace?sessionNumber=${sessionNumber ?? ''}&tab=assignments`
  }
  return '/client/exercises'
}

/** Nhãn của link quay lại, nói đúng nơi người dùng sẽ tới. */
export function backLabelOf(backHref) {
  if (backHref.includes('tab=calendar')) return 'Quay lại lịch bài tập'
  if (backHref.includes('/workspace')) return 'Quay lại buổi trị liệu'
  return 'Quay lại danh sách bài tập'
}
