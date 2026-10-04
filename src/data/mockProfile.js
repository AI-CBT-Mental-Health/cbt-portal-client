/**
 * @file Mock profile overrides — chỉ dùng cho FE-only prototype (chưa có BE).
 *
 * `public/data/counselors.json` là read-only (Vite serve static, không thể
 * ghi ngược). Nhờ vậy mọi chỉnh sửa hồ sơ của therapist được giữ ở
 * localStorage dưới key `cbt-profile-overrides`, theo id counselor.
 *
 * Khi tích hợp BE thật, chỉ cần thay 3 hàm bên dưới bằng axios call tới
 * /counselors/:id (GET/PATCH); phần UI không cần đổi.
 */

const STORAGE_KEY = 'cbt-profile-overrides'

/**
 * Đọc toàn bộ override.
 * @returns {Record<string, object>}
 */
export function getProfileOverrides() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

/**
 * Lấy override của 1 counselor.
 * @param {string} counselorId
 * @returns {object|null}
 */
export function getProfileOverride(counselorId) {
  return getProfileOverrides()[counselorId] || null
}

/**
 * Ghi đè 1 vài field của hồ sơ.
 * Immutability: merge vào object cũ, trả object MỚI.
 *
 * @param {string} counselorId
 * @param {object} patch
 * @returns {object} profile sau khi merge
 */
export function saveProfileOverride(counselorId, patch) {
  const all = getProfileOverrides()
  const merged = { ...(all[counselorId] || {}), ...patch }
  const next = { ...all, [counselorId]: merged }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[mockProfile] save failed:', err)
  }
  return merged
}

/**
 * Xoá override (khôi phục về dữ liệu gốc trong counselors.json).
 * @param {string} counselorId
 */
export function clearProfileOverride(counselorId) {
  const all = getProfileOverrides()
  if (!all[counselorId]) return
  const next = { ...all }
  delete next[counselorId]
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('[mockProfile] clear failed:', err)
  }
}

/**
 * Merge dữ liệu gốc từ counselors.json với override đã lưu.
 * @param {object} counselor - record gốc từ JSON (có thể null)
 * @returns {object|null}
 */
export function mergeProfile(counselor) {
  if (!counselor) return null
  const override = getProfileOverride(counselor.id)
  return override ? { ...counselor, ...override } : counselor
}
