/**
 * @file auditDays — chuẩn hoá chuỗi ngày của audit stats thành biểu đồ liên tục.
 *
 * ## Vì sao cần zero-fill
 *
 * BE `GET /audit/stats` group `byDay` theo ngày **có dữ liệu** — ngày không
 * có audit log vắng mặt khỏi mảng. Biểu đồ vẽ trực tiếp mảng đó thì số cột
 * = số ngày có hoạt động (DB mới có 2 ngày thì thấy đúng 2 cột), không phải
 * số ngày trong cửa sổ 30 ngày mà trang mô tả.
 *
 * Zero-fill ở FE vì đây là quyết định **trình bày**: BE trả dữ liệu thô, còn
 * cửa sổ "30 ngày" là thuộc tính của biểu đồ. BE trả kèm mốc `from` để hai
 * bên không lệch nhau qua đêm.
 *
 * ## Múi giờ
 *
 * `createdAt` lưu dạng `datetime2` và BE `FORMAT(createdAt, 'yyyy-MM-dd')`
 * dùng timezone của phiên MSSQL (server chạy UTC). Vì vậy mốc `from` cũng
 * được quy đổi theo UTC để khớp đúng với cách BE đếm ngày.
 */

/** Số ngày mặc định của biểu đồ audit stats. */
export const AUDIT_STATS_DAYS = 30

/**
 * Chuẩn hoá danh sách ngày của BE thành chuỗi ngày liên tục.
 *
 * @param {Array<{ date: string, count: number }> | null | undefined} byDay
 *   Danh sách ngày CÓ dữ liệu do BE trả về.
 * @param {string | null | undefined} fromISO
 *   Mốc bắt đầu của cửa sổ (ISO) — lấy từ `stats.from` của BE.
 * @param {number} days
 *   Số ngày trong cửa sổ.
 * @returns {Array<{ date: string, count: number }>} ngày tăng dần, thiếu thì count = 0.
 */
export function zeroFillDays(byDay, fromISO, days = AUDIT_STATS_DAYS) {
  if (!fromISO) return []
  const from = new Date(fromISO)
  if (Number.isNaN(from.getTime())) return []

  // Gom số đếm theo ngày — BE đã group sẵn nhưng cộng dồn để an toàn.
  const counts = new Map()
  for (const row of byDay ?? []) {
    if (!row?.date) continue
    counts.set(row.date, (counts.get(row.date) ?? 0) + (row.count ?? 0))
  }

  const rows = []
  for (let i = 0; i < days; i += 1) {
    const day = new Date(from.getTime() + i * 86_400_000)
    const key = day.toISOString().slice(0, 10)
    rows.push({ date: key, count: counts.get(key) ?? 0 })
  }
  return rows
}
