/**
 * @file Mock Schedule — overlay localStorage lên `public/data/schedule.json`.
 *
 * VÌ SAO CẦN FILE NÀY (bug P0 — buổi hẹn tạo xong biến mất):
 * `SchedulePage` giữ sessions trong `useState` và chỉ mutate tại chỗ, còn
 * `mockApiAdapter` bỏ qua mọi method khác GET (chỉ `console.warn`). Nên tạo
 * buổi rồi chuyển trang là mất, và tab "Lịch khả dụng" ở hồ sơ không bao giờ
 * thấy buổi đó.
 *
 * Cách sửa: lưu phần CHÊNH LỆCH (overlay) thay vì copy toàn bộ seed. Nhờ vậy
 * `schedule.json` vẫn là nguồn dữ liệu gốc, còn localStorage chỉ giữ những
 * session đã sửa/xoá/thêm. Hợp nhất = seed + overlay.
 *
 * Pattern: giống hệt mockMyCourses.js — đọc → biến đổi → ghi, luôn trả
 * object MỚI (không mutate object cũ).
 *
 * Khi có BE thật, thay 5 hàm export bên dưới bằng axios; phần UI không đổi.
 */

const STORAGE_KEY = 'cbt-schedule-overlay'

/**
 * @typedef {object} ScheduleOverlay
 * @property {Record<string, object>} upserts - session đã sửa/thêm, ghi đè seed
 * @property {string[]} removed - id session đã xoá khỏi lịch
 */

/** Đọc overlay. Trả về cấu trúc rỗng nếu chưa có hoặc dữ liệu hỏng. */
function getOverlay() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { upserts: {}, removed: [] }
    const parsed = JSON.parse(raw)
    return {
      upserts: parsed?.upserts && typeof parsed.upserts === 'object' ? parsed.upserts : {},
      removed: Array.isArray(parsed?.removed) ? parsed.removed : [],
    }
  } catch {
    return { upserts: {}, removed: [] }
  }
}

/** Ghi overlay xuống localStorage. */
function setOverlay(overlay) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(overlay))
}

/**
 * Hợp nhất seed `schedule.json` với overlay để ra danh sách session đầy đủ.
 *
 * @param {{ sessions?: object[], recurringRules?: object[] }} [seed] - dữ liệu gốc
 * @returns {{ sessions: object[], recurringRules: object[] }}
 */
export function getSchedule(seed) {
  const { upserts, removed } = getOverlay()
  const removedSet = new Set(removed)
  const baseSessions = Array.isArray(seed?.sessions) ? seed.sessions : []
  const baseRules = Array.isArray(seed?.recurringRules) ? seed.recurringRules : []

  const sessions = baseSessions
    .filter((s) => !removedSet.has(s.id))
    // Session đã chỉnh sửa thay thế bản gốc, giữ nguyên thứ tự của seed.
    .map((s) => upserts[s.id] || s)
    // Session mới (không có trong seed) thêm vào cuối.
    .concat(Object.values(upserts).filter((s) => !baseSessions.some((b) => b.id === s.id)))

  return { sessions, recurringRules: baseRules }
}

/**
 * Tạo buổi hẹn mới.
 *
 * @param {object} draft - session mới (chưa có id)
 * @returns {object} session đã lưu
 */
export function createScheduleSession(draft) {
  const { upserts, removed } = getOverlay()
  const session = {
    duration: 50,
    status: 'scheduled',
    ...draft,
    id: draft.id || `ses-new-${Date.now()}`,
    createdAt: draft.createdAt || new Date().toISOString(),
  }
  setOverlay({
    upserts: { ...upserts, [session.id]: session },
    // Xoá khỏi danh sách xoá phòng khi session từng bị xoá lại được tạo mới.
    removed: removed.filter((id) => id !== session.id),
  })
  return session
}

/**
 * Cập nhật một buổi hẹn đã có.
 *
 * `base` là bản session hiện tại (đã hợp nhất seed + overlay). Bắt buộc phải
 * truyền vì nếu session đến từ seed thì chưa có trong `upserts`; còn bản thân
 * hàm thì bất biến, nên vẫn ghi đè bản gốc trong seed.
 *
 * @param {string} id
 * @param {object} patch
 * @param {object} base - session hiện tại để làm nền cho bản mới
 * @returns {object|null} session sau cập nhật
 */
export function updateScheduleSession(id, patch, base) {
  if (!base) return null
  const { upserts, removed } = getOverlay()
  const updated = { ...base, ...patch, id, updatedAt: new Date().toISOString() }
  setOverlay({ upserts: { ...upserts, [id]: updated }, removed })
  return updated
}

/**
 * Xoá một buổi hẹn.
 *
 * Session nằm trong seed phải ghi id vào `removed` vì không thể sửa
 * `public/data/schedule.json` (Vite phục vụ file tĩnh). Session chỉ tồn tại
 * trong overlay thì xoá hẳn khỏi `upserts`.
 *
 * @param {string} id
 * @param {object[]} [seedSessions] - seed gốc, dùng để phân biệt 2 trường hợp
 * @returns {boolean} true nếu có thay đổi
 */
export function removeScheduleSession(id, seedSessions = []) {
  const { upserts, removed } = getOverlay()
  const { [id]: _dropped, ...restUpserts } = upserts
  const inSeed = seedSessions.some((s) => s.id === id)
  const nextRemoved = inSeed && !removed.includes(id) ? [...removed, id] : removed
  setOverlay({ upserts: restUpserts, removed: nextRemoved })
  return true
}

/** Xoá toàn bộ overlay, quay về dữ liệu seed gốc (dùng cho demo/reset). */
export function clearScheduleOverlay() {
  localStorage.removeItem(STORAGE_KEY)
}
