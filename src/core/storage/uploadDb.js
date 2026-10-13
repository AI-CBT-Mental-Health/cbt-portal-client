/**
 * @file uploadDb — lớp lưu trữ file nhị phân bằng IndexedDB.
 *
 * VÌ SAO KHÔNG DÙNG localStorage:
 * localStorage chỉ chứa chuỗi và giới hạn ~5MB — không đủ cho video/PDF,
 * và `JSON.stringify` một Blob sẽ ra `[object Blob]`. IndexedDB lưu được Blob
 * nguyên vẹn và có dung lượng lớn hơn nhiều.
 *
 * Metadata (tên, mime, kích thước) nằm ở `uploadMeta.js` (localStorage) để
 * danh sách tài liệu render được ngay mà không phải mở IndexedDB. File nặng
 * chỉ được tải khi thật sự cần xem.
 *
 * Pure module: không import React.
 *
 * GIỚI HẠN ĐÃ BIẾT: IndexedDB vẫn bị giới hạn theo origin của trình duyệt và
 * người dùng có thể xoá sạch site data. Với prototype FE-only thế này là chấp
 * nhận được; khi có backend thì thay 5 hàm này bằng API upload thật.
 */

const DB_NAME = 'cbt-uploads'
const DB_VERSION = 1
const STORE = 'files'

/** @type {Promise<IDBDatabase>|null} */
let dbPromise = null

/** Mở (và tạo nếu chưa có) database. */
function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Trình duyệt này không hỗ trợ IndexedDB.'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

/** Bọc một IDBRequest thành Promise. */
function toPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/**
 * Sinh id ổn định cho 1 file mới.
 * @param {File} file
 * @returns {string}
 */
export function makeUploadId(file) {
  const stamp = Date.now().toString(36)
  const rand = Math.random().toString(36).slice(2, 8)
  const safeName = (file?.name || 'file').replace(/[^\w.-]+/g, '_').slice(-40)
  return `up-${stamp}-${rand}-${safeName}`
}

/**
 * Lưu 1 file vào IndexedDB.
 *
 * @param {File|Blob} file
 * @param {string} id - id từ makeUploadId
 * @returns {Promise<{id: string, name: string, mime: string, size: number}>}
 * @throws khi hết quota, lỗi được bọc lại bằng thông điệp tiếng Việt
 */
export async function putFile(id, file) {
  try {
    const db = await openDb()
    const tx = db.transaction(STORE, 'readwrite')
    await toPromise(
      tx.objectStore(STORE).put({
        id,
        blob: file,
        mime: file.type || 'application/octet-stream',
        size: file.size || 0,
        name: file.name || '',
        createdAt: new Date().toISOString(),
      }),
    )
    return {
      id,
      name: file.name || '',
      mime: file.type || 'application/octet-stream',
      size: file.size || 0,
    }
  } catch (err) {
    if (err?.name === 'QuotaExceededError') {
      throw new Error(
        'Bộ nhớ trình duyệt đã đầy. Hãy xoá bớt tài liệu đã tải lên trước khi thử lại.',
      )
    }
    throw new Error('Không lưu được tệp. Vui lòng thử lại.')
  }
}

/**
 * Tải 1 file về dạng Blob để hiển thị (URL preview) hoặc tải xuống.
 *
 * @param {string} id
 * @returns {Promise<Blob|null>} null nếu không tìm thấy
 */
export async function getFile(id) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readonly')
  const record = await toPromise(tx.objectStore(STORE).get(id))
  return record?.blob || null
}

/**
 * Tạo object URL tạm để xem trước. Caller chịu trách nhiệm gọi revokeObjectURL.
 *
 * @param {string} id
 * @returns {Promise<string|null>}
 */
export async function getObjectUrl(id) {
  const blob = await getFile(id)
  return blob ? URL.createObjectURL(blob) : null
}

/**
 * Sao chép 1 file sang id mới (giữ nguyên blob).
 *
 * Dùng khi clone tài liệu mẫu của admin về khoá của therapist: cần 2 bản độc
 * lập để xoá/sửa bên này không ảnh hưởng bản gốc.
 *
 * @param {string} sourceId
 * @param {string} targetId
 * @returns {Promise<Blob|null>} null nếu nguồn không tồn tại
 */
export async function copyFile(sourceId, targetId) {
  const source = await getFile(sourceId)
  if (!source) return null
  await putFile(targetId, source)
  return source
}

/**
 * Xoá 1 file khỏi IndexedDB.
 *
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function deleteFile(id) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  await toPromise(tx.objectStore(STORE).delete(id))
}

/** @returns {Promise<string[]>} danh sách id đang lưu */
export async function listFileIds() {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readonly')
  const keys = await toPromise(tx.objectStore(STORE).getAllKeys())
  return keys || []
}

/**
 * Xoá toàn bộ file đã tải lên (dùng cho reset demo).
 * @returns {Promise<void>}
 */
export async function clearAllFiles() {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  await toPromise(tx.objectStore(STORE).clear())
}
