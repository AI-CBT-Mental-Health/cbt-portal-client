/**
 * @file chatKeyDb — IndexedDB storage cho E2E chat private keys.
 *
 * TÁCH RIÊNG khỏi `uploadDb.js` vì:
 * 1. Security boundary khác (key material không share với file upload).
 * 2. Schema upgrade độc lập: nếu uploadDb bump version → không ảnh hưởng keys.
 * 3. Sau này có thể wrap keys bằng WebAuthn / OS keychain — chỉ cần sửa file này.
 *
 * Pure module: không import React.
 *
 * LƯU Ý BẢO MẬT: hiện lưu private key PLAINTEXT trong IndexedDB (browser per-origin
 * sandbox). Khi production, bổ sung lớp wrap bằng passphrase session (in-memory)
 * hoặc WebAuthn assertion. Xem ADR-002 §8.3.
 */

const DB_NAME = 'cbt-chat-keys'
const DB_VERSION = 1
const STORE = 'keys'

/** @type {Promise<IDBDatabase>|null} */
let dbPromise = null

function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Trình duyệt không hỗ trợ IndexedDB'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'userId' })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
  return dbPromise
}

function toPromise(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

/**
 * Lưu private key cho 1 counselor.
 * @param {string} userId
 * @param {{keyId: string, x25519Private: string, x25519Public: string, ed25519Private: string, ed25519Public: string, createdAt: string}} row
 */
export async function putKey(userId, row) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  await toPromise(tx.objectStore(STORE).put({ userId, ...row }))
}

/**
 * @param {string} userId
 * @returns {Promise<{keyId: string, x25519Private: string, x25519Public: string, ed25519Private: string, ed25519Public: string, createdAt: string} | null>}
 */
export async function getKey(userId) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readonly')
  const record = await toPromise(tx.objectStore(STORE).get(userId))
  return record || null
}

/** @param {string} userId */
export async function deleteKey(userId) {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readwrite')
  await toPromise(tx.objectStore(STORE).delete(userId))
}

/** @returns {Promise<string[]>} danh sách userId đang có key */
export async function listKeys() {
  const db = await openDb()
  const tx = db.transaction(STORE, 'readonly')
  const keys = await toPromise(tx.objectStore(STORE).getAllKeys())
  return keys || []
}
