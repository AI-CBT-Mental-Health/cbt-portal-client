/**
 * @file conflictMessages — format conflict thành message tiếng Việt dễ đọc.
 *
 * Tách riêng khỏi component để:
 *   1. Cùng 1 nguồn message cho (a) banner cảnh báo trong form tạo/sửa,
 *      (b) lỗi chặn lưu, (c) banner read mode — đảm bảo UX nhất quán.
 *   2. Unit test được — component phụ thuộc React Query, i18n, DOM event…
 *      khó test, nhưng pure function thì test 1 phát xong.
 *   3. Tương lai có thể tách thành i18n key (`vi.json`) mà không sửa UI.
 *
 * Quy ước format (giữ ngắn gọn vì hiển thị trong banner dạng danh sách):
 *
 *   "Trùng với buổi "{title}" của {clientName} ({HH:mm}–{HH:mm}), chồng {N} phút."
 *
 * Nếu session không có title thì hiển thị "Chưa đặt tên" (mặc định của UI);
 * nếu không có clientName thì bỏ phần "của …" để tránh "...của (09:00–10:00)".
 *
 * @typedef {{ session: { title?: string|null, clientName?: string|null, scheduledAt: string, duration?: number }, overlapMin: number }} ConflictInput
 */

/**
 * @param {ConflictInput} c
 * @returns {string}
 */
export function formatConflictReason(c) {
  const { session: other, overlapMin } = c
  const start = new Date(other.scheduledAt)
  const end = new Date(start.getTime() + (other.duration || 60) * 60000)
  const hhmm = (d) => d.toTimeString().slice(0, 5)
  const hasTitle = other.title && String(other.title).trim() !== ''
  const titlePart = hasTitle
    ? `buổi "${other.title}"`
    : 'một buổi khác'
  const clientPart = other.clientName ? ` của ${other.clientName}` : ''
  const timePart = ` (${hhmm(start)}–${hhmm(end)})`
  const overlapPart = `, chồng ${Math.round(overlapMin)} phút`
  return `Trùng với ${titlePart}${clientPart}${timePart}${overlapPart}.`
}
