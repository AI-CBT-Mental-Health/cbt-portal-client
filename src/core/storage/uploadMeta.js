/**
 * @file uploadMeta — metadata của file đã tải lên, lưu trong localStorage.
 *
 * Tách khỏi `uploadDb.js` có chủ ý: danh sách tài liệu cần render ngay (tiêu đề,
 * tên file, kích thước) nên phải đọc được đồng bộ; đọc IndexedDB bất đồng bộ
 * sẽ làm mọi list phải có trạng thái loading. File nhị phân thì vẫn nằm ở
 * IndexedDB và chỉ tải khi thật sự mở xem.
 *
 * @typedef {object} UploadMeta
 * @property {string} id
 * @property {string} name
 * @property {string} mime
 * @property {number} size
 * @property {string} [scope] - nơi gắn: course/session/profile
 * @property {string} [scopeId] - id của session/curriculum chứa file
 * @property {string} createdAt
 *
 * Pattern giống `src/data/mockMyCourses.js`: đọc → biến đổi → ghi, luôn trả
 * object MỚI.
 */

const STORAGE_KEY = 'cbt-upload-meta'

/** @returns {UploadMeta[]} */
function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

/** @param {UploadMeta[]} list */
function writeAll(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

/**
 * Thêm 1 file vào danh sách (ghi đè nếu trùng id).
 *
 * @param {UploadMeta} meta
 * @returns {UploadMeta[]} danh sách sau khi thêm
 */
export function addUploadMeta(meta) {
  const next = [...readAll().filter((m) => m.id !== meta.id), meta]
  writeAll(next)
  return next
}

/**
 * @param {string} id
 * @returns {UploadMeta|null}
 */
export function getUploadMeta(id) {
  return readAll().find((m) => m.id === id) || null
}

/**
 * @param {string} [scope]
 * @param {string} [scopeId]
 * @returns {UploadMeta[]}
 */
export function listUploads(scope, scopeId) {
  const all = readAll()
  if (scope == null) return all
  return all.filter((m) => m.scope === scope && (scopeId == null || m.scopeId === scopeId))
}

/**
 * Xoá metadata của 1 file.
 *
 * @param {string} id
 * @returns {UploadMeta[]} danh sách sau khi xoá
 */
export function removeUploadMeta(id) {
  const next = readAll().filter((m) => m.id !== id)
  writeAll(next)
  return next
}

/** Xoá toàn bộ metadata (dùng cho reset demo). */
export function clearUploadMeta() {
  localStorage.removeItem(STORAGE_KEY)
}

/**
 * Định dạng kích thước file cho người dùng đọc.
 *
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}
