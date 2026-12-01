/**
 * @file keyVault — encrypted-at-rest vault for E2E chat private keys.
 *
 * Private keys are wrapped with a key derived from the user's PIN/passphrase.
 * A trusted browser also retains a non-extractable device CryptoKey and a
 * separately wrapped copy for automatic unlock. Browser-profile access or XSS
 * can use that device key; PIN protection alone no longer gates this device.
 * The portable PIN-protected record uses:
 *
 *   wrapKey  = PBKDF2-SHA256(passphrase, salt, 310000, 32 bytes)
 *   plaintext= x25519Private(32) || ed25519Private(32)   -> 64 bytes
 *   ct       = AES-GCM-256(wrapKey, iv, plaintext, AAD = userId)
 *
 * The public keys stay in cleartext (they are public by definition).
 *
 * Rules enforced here:
 * - Plaintext private keys are NEVER written to any persistent storage.
 * - Decrypted private keys live only in a module-level Map (RAM) and are
 *   dropped by `lockVault()` (called on logout).
 * - Never localStorage / sessionStorage.
 *
 * The storage backend is injectable (`__setStorageForTest`) so tests can run
 * against an in-memory stub instead of a real IndexedDB.
 */

/* global Buffer */
import { deleteKey, getKey, listKeys, putKey } from './chatKeyDb.js'

// ─── Constants ──────────────────────────────────────────────────────────────

/** Vault record version — bumped when the on-disk shape changes. */
export const VAULT_VERSION = 2

/** KDF parameters (PBKDF2-HMAC-SHA256). */
export const KDF_NAME = 'PBKDF2-SHA256'
export const KDF_ITERATIONS = 310000

/** AEAD used to wrap the private keys. */
export const WRAP_ALG = 'AES-GCM'

const SALT_BYTES = 16
const IV_BYTES = 12
const WRAP_KEY_BYTES = 32
const X25519_KEY_BYTES = 32
const ED25519_KEY_BYTES = 32

// ─── Base64 helpers (kept local to avoid a circular import with cryptoClient) ─

function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64')
  }
  let binary = ''
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  for (let i = 0; i < arr.byteLength; i++) {
    binary += String.fromCharCode(arr[i])
  }
  return btoa(binary)
}

function base64ToBytes(b64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'))
  }
  const binary = atob(b64)
  const arr = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i)
  return arr
}

function utf8ToBytes(text) {
  return new TextEncoder().encode(text)
}

function concatBytes(a, b) {
  const out = new Uint8Array(a.length + b.length)
  out.set(a, 0)
  out.set(b, a.length)
  return out
}

// ─── Storage seam ──────────────────────────────────────────────────────────

/**
 * @typedef {Object} VaultStorage
 * @property {(userId: string) => Promise<Object|null>} get
 * @property {(userId: string, record: Object) => Promise<void>} put
 * @property {(userId: string) => Promise<void>} delete
 * @property {() => Promise<string[]>} list
 */

const legacyVaultIds = new Map()

/** Default backend — the real IndexedDB store from `chatKeyDb.js`. */
const indexedDbStorage = {
  get: async (userId) =>
    (await getKey(userId)) ||
    (legacyVaultIds.has(userId) ? getKey(legacyVaultIds.get(userId)) : null),
  put: (userId, record) => putKey(userId, record),
  delete: async (userId) => {
    await deleteKey(userId)
    if (legacyVaultIds.has(userId)) await deleteKey(legacyVaultIds.get(userId))
  },
  list: () => listKeys(),
}

/** @type {VaultStorage} */
let storage = indexedDbStorage

/**
 * Inject a storage backend (tests only). Pass `null` to restore IndexedDB.
 *
 * @param {VaultStorage|null} next
 */
export function __setStorageForTest(next) {
  storage = next ?? indexedDbStorage
}

// ─── RAM-only unlocked keys ────────────────────────────────────────────────

/**
 * @typedef {Object} UnlockedKeys
 * @property {Uint8Array} x25519Private
 * @property {Uint8Array} ed25519Private
 * @property {string} [keyId]
 */

/** @type {Map<string, UnlockedKeys>} userId -> decrypted private keys (RAM only) */
const unlockedVaults = new Map()

// ─── Helpers ───────────────────────────────────────────────────────────────

/**
 * Normalize the accepted key shapes into flat byte fields.
 * Accepts `{ x25519Private, x25519Public, ed25519Private, ed25519Public }`
 * and the bundle shape `{ x25519: { privateKey, publicKey }, ... }`.
 *
 * @param {Object} keys
 * @returns {{x25519Private: Uint8Array, x25519Public: Uint8Array, ed25519Private: Uint8Array, ed25519Public: Uint8Array}}
 */
function normalizeKeys(keys) {
  if (!keys) throw new Error('Thiếu key material')
  const x = keys.x25519Private
    ? { privateKey: keys.x25519Private, publicKey: keys.x25519Public }
    : keys.x25519
  const ed = keys.ed25519Private
    ? { privateKey: keys.ed25519Private, publicKey: keys.ed25519Public }
    : keys.ed25519
  if (!x?.privateKey || !ed?.privateKey) {
    throw new Error('Thiếu private key (x25519 / ed25519)')
  }
  return {
    x25519Private: x.privateKey,
    x25519Public: x.publicKey,
    ed25519Private: ed.privateKey,
    ed25519Public: ed.publicKey,
  }
}

/**
 * Derive the AES-GCM wrapping key from the passphrase.
 *
 * @param {string} passphrase
 * @param {Uint8Array} salt
 * @param {number} [iterations]
 * @returns {Promise<CryptoKey>}
 */
async function deriveWrappingKey(passphrase, salt, iterations = KDF_ITERATIONS) {
  const material = await crypto.subtle.importKey('raw', utf8ToBytes(passphrase), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    WRAP_KEY_BYTES * 8,
  )
  return crypto.subtle.importKey('raw', bits, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

/**
 * @param {string} code
 * @param {string} message
 * @returns {Error}
 */
function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

// Device trust stores a non-extractable CryptoKey and a separately encrypted copy.
// No PIN or plaintext private key is persisted. Clearing browser data removes trust.
export function registerLegacyVaultId(userId, legacyUserId) {
  if (userId && legacyUserId && userId !== legacyUserId) legacyVaultIds.set(userId, legacyUserId)
}

async function rememberDevice(userId, record, plaintext) {
  try {
    const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ])
    const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
    const ct = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: utf8ToBytes(
          `${record.userId === legacyVaultIds.get(userId) ? record.userId : userId}:${record.keyId}`,
        ),
      },
      key,
      plaintext,
    )
    await storage.put(userId, { ...record, device: { key, iv, ct } })
  } catch {
    // Private browsing/storage failures must not prevent a manual unlock.
  }
}

async function restoreDeviceVault(userId, record) {
  if (!record.device || record.version !== VAULT_VERSION) return false
  try {
    const { key, iv, ct } = record.device
    const plaintext = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: utf8ToBytes(
          `${record.userId === legacyVaultIds.get(userId) ? record.userId : userId}:${record.keyId}`,
        ),
      },
      key,
      ct,
    )
    const bytes = new Uint8Array(plaintext)
    if (bytes.length !== X25519_KEY_BYTES + ED25519_KEY_BYTES) return false
    unlockedVaults.set(userId, {
      x25519Private: bytes.slice(0, X25519_KEY_BYTES),
      ed25519Private: bytes.slice(X25519_KEY_BYTES),
      keyId: record.keyId,
    })
    return true
  } catch {
    return false
  }
}

// ─── Public API ────────────────────────────────────────────────────────────

/**
 * True when a vault record exists for this user (locked or unlocked).
 *
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
export async function hasVault(userId) {
  if (!userId) return false
  const record =
    (await storage.get(userId)) ||
    (legacyVaultIds.has(userId) ? await storage.get(legacyVaultIds.get(userId)) : null)
  if (record && !unlockedVaults.has(userId)) await restoreDeviceVault(userId, record)
  return Boolean(record)
}

/**
 * Read the raw (still encrypted) vault record.
 *
 * @param {string} userId
 * @returns {Promise<Object|null>}
 */
export async function getVaultRecord(userId) {
  if (!userId) return null
  return storage.get(userId)
}

/**
 * Create (or overwrite) an encrypted vault for a user.
 *
 * The private keys are wrapped with AES-GCM; only the ciphertext is persisted.
 * On success the vault is unlocked in RAM.
 *
 * @param {Object} args
 * @param {string} args.userId
 * @param {string} args.keyId — key id returned by the backend
 * @param {Object} args.keys — private/public key bytes
 * @param {string} args.passphrase
 * @returns {Promise<Object>} the stored (encrypted) record
 */
export async function createVault({ userId, keyId, keys, passphrase }) {
  if (!userId) throw new Error('Thiếu userId')
  if (!passphrase || (!/^\d{6}$/.test(passphrase) && passphrase.length < 8)) {
    throw new Error('Nhập mã PIN đúng 6 chữ số hoặc mật khẩu cũ từ 8 ký tự')
  }
  const k = normalizeKeys(keys)

  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const wrapKey = await deriveWrappingKey(passphrase, salt)

  const plaintext = concatBytes(k.x25519Private, k.ed25519Private)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: utf8ToBytes(userId) },
    wrapKey,
    plaintext,
  )

  const record = {
    userId,
    keyId,
    version: VAULT_VERSION,
    kdf: {
      name: KDF_NAME,
      iterations: KDF_ITERATIONS,
      salt: bytesToBase64(salt),
    },
    wrap: {
      alg: WRAP_ALG,
      iv: bytesToBase64(iv),
      ct: bytesToBase64(new Uint8Array(ciphertext)),
    },
    public: {
      x25519: k.x25519Public ? bytesToBase64(k.x25519Public) : null,
      ed25519: k.ed25519Public ? bytesToBase64(k.ed25519Public) : null,
    },
    createdAt: new Date().toISOString(),
  }

  await storage.put(userId, record)
  await rememberDevice(userId, record, plaintext)
  unlockedVaults.set(userId, {
    x25519Private: k.x25519Private,
    ed25519Private: k.ed25519Private,
    keyId,
  })
  return record
}

/**
 * Unlock a vault with the passphrase and keep the keys in RAM.
 *
 * @param {string} userId
 * @param {string} passphrase
 * @returns {Promise<{x25519Private: Uint8Array, ed25519Private: Uint8Array}>}
 * @throws Error with `.code === 'WRONG_PASSPHRASE'` when AES-GCM auth fails,
 *         `.code === 'VAULT_NOT_FOUND'` when there is no record,
 *         `.code === 'VAULT_LEGACY'` when the record is still the v1 plaintext shape.
 */
export async function unlockVault(userId, passphrase) {
  if (!userId) throw codedError('VAULT_NOT_FOUND', 'Thiếu userId')
  if (!passphrase) throw codedError('WRONG_PASSPHRASE', 'Thiếu passphrase')

  const record =
    (await storage.get(userId)) ||
    (legacyVaultIds.has(userId) ? await storage.get(legacyVaultIds.get(userId)) : null)
  if (!record) throw codedError('VAULT_NOT_FOUND', 'Không tìm thấy vault cho tài khoản này')
  if (record.version !== VAULT_VERSION || !record.wrap?.ct) {
    throw codedError('VAULT_LEGACY', 'Vault chưa được mã hoá — cần migrate')
  }

  const salt = base64ToBytes(record.kdf.salt)
  const iv = base64ToBytes(record.wrap.iv)
  const ct = base64ToBytes(record.wrap.ct)
  const wrapKey = await deriveWrappingKey(passphrase, salt, record.kdf.iterations)

  let plaintext
  try {
    plaintext = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
        additionalData: utf8ToBytes(
          record.userId === legacyVaultIds.get(userId) ? record.userId : userId,
        ),
      },
      wrapKey,
      ct,
    )
  } catch {
    // AES-GCM auth tag mismatch -> wrong passphrase OR wrong AAD (other userId).
    throw codedError('WRONG_PASSPHRASE', 'Passphrase không đúng')
  }

  const bytes = new Uint8Array(plaintext)
  if (bytes.length !== X25519_KEY_BYTES + ED25519_KEY_BYTES) {
    throw codedError('VAULT_CORRUPT', 'Nội dung vault không hợp lệ')
  }
  const x25519Private = bytes.slice(0, X25519_KEY_BYTES)
  const ed25519Private = bytes.slice(X25519_KEY_BYTES)

  await rememberDevice(userId, record, bytes)
  unlockedVaults.set(userId, { x25519Private, ed25519Private, keyId: record.keyId })
  return { x25519Private, ed25519Private }
}

/**
 * Drop the decrypted keys from RAM (call on logout).
 *
 * @param {string} userId
 */
export function lockVault(userId) {
  unlockedVaults.delete(userId)
}

/**
 * @param {string} userId
 * @returns {boolean}
 */
export function isVaultUnlocked(userId) {
  return unlockedVaults.has(userId)
}

/**
 * Get the unlocked keys from RAM, if any.
 *
 * @param {string} userId
 * @returns {UnlockedKeys|null}
 */
export function getUnlockedKeys(userId) {
  return unlockedVaults.get(userId) ?? null
}

/**
 * Migrate a legacy v1 record (plaintext private keys, no `version` field) to
 * the encrypted v2 shape and remove the plaintext fields.
 *
 * @param {string} userId
 * @param {string} passphrase
 * @returns {Promise<Object>} the new v2 record
 */
export async function migrateLegacyVault(userId, passphrase) {
  const record =
    (await storage.get(userId)) ||
    (legacyVaultIds.has(userId) ? await storage.get(legacyVaultIds.get(userId)) : null)
  if (!record) throw codedError('VAULT_NOT_FOUND', 'Không tìm thấy vault cho tài khoản này')
  if (record.version === VAULT_VERSION && record.wrap?.ct) return record
  if (!record.x25519Private || !record.ed25519Private) {
    throw codedError('VAULT_CORRUPT', 'Bản ghi vault cũ không hợp lệ')
  }
  const migrated = await createVault({
    userId,
    keyId: record.keyId,
    keys: {
      x25519Private: base64ToBytes(record.x25519Private),
      x25519Public: record.x25519Public ? base64ToBytes(record.x25519Public) : null,
      ed25519Private: base64ToBytes(record.ed25519Private),
      ed25519Public: record.ed25519Public ? base64ToBytes(record.ed25519Public) : null,
    },
    passphrase,
  })
  return migrated
}

/**
 * Delete the vault record entirely (used by the "clear key" path).
 *
 * @param {string} userId
 */
export async function deleteVault(userId) {
  unlockedVaults.delete(userId)
  await storage.delete(userId)
}

/** Test-only helper: clear the RAM cache between tests. */
export function __resetUnlockedForTest() {
  unlockedVaults.clear()
}
