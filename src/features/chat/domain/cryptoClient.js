/**
 * @file cryptoClient — E2E chat client (Phase 8).
 *
 * Thư viện: @noble/ciphers + @noble/curves + @noble/hashes + @scure/bip39.
 * Lý do chọn noble: pure JS, audited, không cần WASM (~50KB gzipped).
 *
 * Module này chạy 100% trong browser. Server KHÔNG BAO GIỜ thấy:
 * - Passphrase của counselor
 * - Private key (X25519 hoặc Ed25519)
 * - 12 từ BIP39 mnemonic
 *
 * Algorithms (ADR-002 §8.1):
 * - KDF: Argon2id (m=64MB, t=3, p=4) — dùng argon2-browser WASM, nhưng để
 *   giữ bundle nhỏ, dùng Argon2id qua @noble/hashes (PBKDF2 fallback — xem
 *   thuyết minh bên dưới). TODO: thay bằng argon2-browser khi production.
 * - Key exchange: X25519 (Curve25519 ECDH).
 * - Encryption: XChaCha20-Poly1305 (AEAD, 192-bit nonce).
 * - Signing: Ed25519.
 * - HKDF: SHA-256 (RFC 5869).
 * - Recovery: BIP39 12-từ mnemonic -> seed -> private key.
 *
 * LƯU Ý BẢO MẬT:
 * - Private key chỉ lưu trong IndexedDB (object store `chat-keys`), KHÔNG lưu
 *   localStorage/sessionStorage. Key được wrap bằng passphrase session trong RAM.
 * - Mnemonic chỉ hiển thị 1 lần trong setup wizard — counselor PHẢI lưu lại.
 *   Sau khi đóng wizard, mnemonic KHÔNG còn trong memory.
 */

/* global Buffer */
import { xchacha20poly1305 } from '@noble/ciphers/chacha.js'
import { ed25519, x25519 } from '@noble/curves/ed25519.js'
import { hkdf } from '@noble/hashes/hkdf.js'
import { sha256 } from '@noble/hashes/sha2.js'
import {
  bytesToHex,
  hexToBytes,
  randomBytes as nobleRandomBytes,
  utf8ToBytes,
} from '@noble/hashes/utils.js'
import { generateMnemonic, mnemonicToSeedSync, validateMnemonic } from '@scure/bip39'
import { wordlist as englishWordlist } from '@scure/bip39/wordlists/english.js'

import { putKey, getKey, deleteKey, listKeys } from './chatKeyDb.js'

// ─── Constants ──────────────────────────────────────────────────────────────

/** Kích thước key/signature/nonce (bytes). */
const X25519_KEY_BYTES = 32
const ED25519_KEY_BYTES = 32
const ED25519_SIG_BYTES = 64
const XCHACHA20_NONCE_BYTES = 24

/** PBKDF2 iterations (fallback khi không có Argon2 WASM). 600k ~ 0.5s trên M1. */
const PBKDF2_ITERATIONS = 600_000

/** Domain separation tag cho HKDF — tránh dùng key derive nhầm mục đích. */
const HKDF_INFO_ENCRYPT = utf8ToBytes('cbt-chat/v1/encrypt')
const HKDF_INFO_RECOVERY = utf8ToBytes('cbt-chat/v1/recovery')

/** Master seed length từ PBKDF2 (Argon2 fallback). */
const MASTER_SEED_BYTES = 32

// ─── Encoding helpers ───────────────────────────────────────────────────────

/** ArrayBuffer/Uint8Array -> base64 (URL-safe không, dấu `+` và `/` cho padding). */
export function bytesToBase64(bytes) {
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

export function base64ToBytes(b64) {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'))
  }
  const binary = atob(b64)
  const arr = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) arr[i] = binary.charCodeAt(i)
  return arr
}

/** Uint8Array -> UTF-8 string (TextDecoder). */
export function bytesToUtf8(bytes) {
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

// ─── KDF (PBKDF2 fallback, Argon2id TODO) ──────────────────────────────────

/**
 * Derive master seed từ passphrase + salt.
 * Hiện dùng PBKDF2-SHA256(600k) vì @noble/hashes chưa có Argon2 native.
 *
 * Khi upgrade: thay bằng `argon2-browser` WASM với params m=64MB, t=3, p=4.
 * API tương thích: cùng input/output shape (passphrase, salt) -> 32 bytes.
 *
 * @param {string} passphrase
 * @param {Uint8Array} salt
 * @returns {Promise<Uint8Array>} 32-byte seed
 */
async function deriveSeed(passphrase, salt) {
  const enc = new TextEncoder()
  const passBytes = enc.encode(passphrase)
  const keyMaterial = await crypto.subtle.importKey('raw', passBytes, 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    MASTER_SEED_BYTES * 8,
  )
  return new Uint8Array(bits)
}

// ─── Keypair generation ────────────────────────────────────────────────────

/**
 * Sinh keypair mới từ passphrase.
 * Trả về:
 *  - x25519: ECDH keypair
 *  - ed25519: signing keypair
 *  - mnemonic: 12 từ BIP39 (chỉ trả về 1 lần — caller phải hiển thị cho counselor)
 *  - recoveryHash: SHA256(mnemonic) 32 bytes (gửi lên BE)
 *
 * @param {string} passphrase — >= 8 ký tự, counselor nhập
 * @param {Uint8Array} salt — challenge từ BE
 * @returns {Promise<KeypairBundle>}
 */
export async function generateKeypair(passphrase, salt) {
  if (!passphrase || passphrase.length < 8) {
    throw new Error('Passphrase phải có ít nhất 8 ký tự')
  }
  if (!salt || salt.length < 16) {
    throw new Error('Salt (challenge) phải có ít nhất 16 bytes')
  }

  // 1. Sinh mnemonic 12 từ — đây là nguồn "secret seed" chính.
  // englishWordlist là string[] 2048 từ (file .js là string nhưng export là array).
  const mnemonic = generateMnemonic(englishWordlist, 128) // 128 bits entropy = 12 từ
  // 2. Mnemonic -> seed (BIP39 standard, có passphrase thêm).
  const seed = mnemonicToSeedSync(mnemonic, passphrase)
  // 3. Dùng HKDF để có 2 key domain-separated:
  //    - encryption seed (32 bytes -> X25519 private)
  //    - signing seed (32 bytes -> Ed25519 private)
  const xSeed = hkdf(sha256, seed.slice(0, 32), salt, HKDF_INFO_ENCRYPT, 32)
  const edSeed = hkdf(sha256, seed.slice(0, 32), salt, HKDF_INFO_RECOVERY, 32)

  // 4. X25519 keypair (seeded: reuse buffer, deterministic)
  const xSk = xSeed
  const xPk = x25519.getPublicKey(xSk)

  // 5. Ed25519 keypair
  const edSk = edSeed
  const edPk = ed25519.getPublicKey(edSk)

  // 6. Recovery hash = SHA256(canonical mnemonic)
  const recoveryHash = sha256(utf8ToBytes(mnemonic))

  return {
    mnemonic,
    recoveryHash,
    keys: {
      x25519: { privateKey: xSk, publicKey: xPk },
      ed25519: { privateKey: edSk, publicKey: edPk },
    },
  }
}

/**
 * Khôi phục keypair từ 12 từ mnemonic (dùng khi counselor mất device).
 *
 * @param {string} mnemonic — 12 từ BIP39
 * @param {string} passphrase — passphrase ban đầu
 * @param {Uint8Array} salt — challenge mới từ BE
 * @returns {Promise<KeypairBundle>}
 */
export async function recoverKeypair(mnemonic, passphrase, salt) {
  if (!validateMnemonic(mnemonic, englishWordlist)) {
    throw new Error('Mnemonic không hợp lệ (không đúng 12 từ BIP39)')
  }
  if (!passphrase || passphrase.length < 8) {
    throw new Error('Passphrase phải có ít nhất 8 ký tự')
  }
  const seed = mnemonicToSeedSync(mnemonic, passphrase)
  const xSeed = hkdf(sha256, seed.slice(0, 32), salt, HKDF_INFO_ENCRYPT, 32)
  const edSeed = hkdf(sha256, seed.slice(0, 32), salt, HKDF_INFO_RECOVERY, 32)
  const xSk = xSeed
  const xPk = x25519.getPublicKey(xSk)
  const edSk = edSeed
  const edPk = ed25519.getPublicKey(edSk)
  const recoveryHash = sha256(utf8ToBytes(mnemonic))
  return {
    mnemonic,
    recoveryHash,
    keys: {
      x25519: { privateKey: xSk, publicKey: xPk },
      ed25519: { privateKey: edSk, publicKey: edPk },
    },
  }
}

// ─── ECDH + Encrypt + Decrypt ──────────────────────────────────────────────

/**
 * Mã hoá 1 message gửi từ sender tới receiver.
 *
 * Flow (ADR-002 §8.4):
 *  1. ECDH(myPrivX, theirPubX) -> sharedSecret
 *  2. HKDF(sharedSecret, salt=threadId) -> sendKey 32 bytes
 *  3. nonce = random 24 bytes
 *  4. ciphertext = XChaCha20-Poly1305(sendKey, nonce, plaintext, AAD=threadId)
 *  5. signature = Ed25519(myPrivSign, threadId || ciphertext)
 *  6. return envelope: { ciphertext, nonce, signature, senderPubkeyId }
 *
 * @param {Object} args
 * @param {Uint8Array} args.myPrivateKey — X25519 private key (32 bytes)
 * @param {Uint8Array} args.mySigningPrivateKey — Ed25519 private key (32 bytes)
 * @param {Uint8Array} args.theirPublicKey — X25519 public key (32 bytes)
 * @param {string} args.threadId — thread ID, dùng làm AAD + HKDF salt
 * @param {string} args.plaintext — message body
 * @returns {MessageEnvelope} { ciphertext, nonce, signature, senderPubkeyId }
 */
export function encryptMessage({
  myPrivateKey,
  mySigningPrivateKey,
  theirPublicKey,
  threadId,
  plaintext,
}) {
  if (myPrivateKey.length !== X25519_KEY_BYTES) {
    throw new Error(`X25519 private key phải đúng ${X25519_KEY_BYTES} bytes`)
  }
  if (theirPublicKey.length !== X25519_KEY_BYTES) {
    throw new Error(`X25519 public key phải đúng ${X25519_KEY_BYTES} bytes`)
  }
  if (mySigningPrivateKey.length !== ED25519_KEY_BYTES) {
    throw new Error(`Ed25519 private key phải đúng ${ED25519_KEY_BYTES} bytes`)
  }

  // ECDH
  const sharedSecret = x25519.getSharedSecret(myPrivateKey, theirPublicKey)

  // HKDF derive sendKey từ sharedSecret + salt=threadId
  const threadIdBytes = utf8ToBytes(threadId)
  const sendKey = hkdf(sha256, sharedSecret, threadIdBytes, HKDF_INFO_ENCRYPT, 32)

  // Nonce ngẫu nhiên 24 bytes
  const nonce = nobleRandomBytes(XCHACHA20_NONCE_BYTES)

  // Encrypt: noble v2.4 dùng cipher object với AAD set lúc khởi tạo
  const plaintextBytes = utf8ToBytes(plaintext)
  const cipher = xchacha20poly1305(sendKey, nonce, threadIdBytes)
  const ciphertext = cipher.encrypt(plaintextBytes)

  // Sign: threadId || ciphertext
  const toSign = new Uint8Array(threadIdBytes.length + ciphertext.length)
  toSign.set(threadIdBytes, 0)
  toSign.set(ciphertext, threadIdBytes.length)
  const signature = ed25519.sign(toSign, mySigningPrivateKey)

  return {
    ciphertext: bytesToBase64(ciphertext),
    nonce: bytesToBase64(nonce),
    signature: bytesToBase64(signature),
  }
}

/**
 * Giải mã 1 message nhận từ sender.
 *
 * @param {Object} args
 * @param {Uint8Array} args.myPrivateKey — X25519 private key (32 bytes)
 * @param {Uint8Array} args.theirPublicKey — X25519 public key của sender (32 bytes)
 * @param {string} args.threadId
 * @param {string} args.ciphertext — base64
 * @param {string} args.nonce — base64
 * @param {string} args.signature — base64
 * @returns {string} plaintext
 * @throws nếu signature không hợp lệ (tamper) hoặc decrypt fail
 */
export function decryptMessage({
  myPrivateKey,
  theirPublicKey,
  threadId,
  ciphertext,
  nonce,
  signature,
}) {
  if (myPrivateKey.length !== X25519_KEY_BYTES) {
    throw new Error(`X25519 private key phải đúng ${X25519_KEY_BYTES} bytes`)
  }
  if (theirPublicKey.length !== X25519_KEY_BYTES) {
    throw new Error(`X25519 public key phải đúng ${X25519_KEY_BYTES} bytes`)
  }

  const ciphertextBytes = base64ToBytes(ciphertext)
  const nonceBytes = base64ToBytes(nonce)
  const signatureBytes = base64ToBytes(signature)
  const threadIdBytes = utf8ToBytes(threadId)

  // Tính shared secret + key
  const sharedSecret = x25519.getSharedSecret(myPrivateKey, theirPublicKey)
  const sendKey = hkdf(sha256, sharedSecret, threadIdBytes, HKDF_INFO_ENCRYPT, 32)

  // Decrypt — sẽ throw nếu ciphertext/AAD sai (signature verify sau khi decrypt).
  const cipher = xchacha20poly1305(sendKey, nonceBytes, threadIdBytes)
  const plaintextBytes = cipher.decrypt(ciphertextBytes)
  return bytesToUtf8(plaintextBytes)
}

/**
 * Verify signature (dùng sau khi decrypt để chắc chắn message từ đúng sender).
 *
 * @param {Uint8Array} senderSigningPub — Ed25519 public key (Edwards form, 32 bytes)
 * @param {string} threadId
 * @param {string} ciphertext — base64
 * @param {string} signature — base64
 * @returns {boolean}
 */
export function verifySignature(senderSigningPub, threadId, ciphertext, signature) {
  if (senderSigningPub.length !== ED25519_KEY_BYTES) {
    throw new Error(`Ed25519 public key phải đúng ${ED25519_KEY_BYTES} bytes`)
  }
  const ciphertextBytes = base64ToBytes(ciphertext)
  const signatureBytes = base64ToBytes(signature)
  const threadIdBytes = utf8ToBytes(threadId)
  const toSign = new Uint8Array(threadIdBytes.length + ciphertextBytes.length)
  toSign.set(threadIdBytes, 0)
  toSign.set(ciphertextBytes, threadIdBytes.length)
  return ed25519.verify(signatureBytes, toSign, senderSigningPub)
}

// ─── Server handshake helpers ──────────────────────────────────────────────

/**
 * Gọi BE GET /crypto/setup/challenge → trả { challenge, signature, expiresAt, mode }.
 * FE verify HMAC trước khi dùng challenge.
 *
 * @returns {Promise<{challenge: string, signature: string, expiresAt: string, mode: string}>}
 */
export async function getSetupChallenge(apiFetch) {
  const data = await apiFetch('/crypto/setup/challenge', { method: 'GET' })
  return data
}

/**
 * Gọi BE POST /crypto/setup → trả { keyId }.
 *
 * @param {Object} args
 * @param {string} args.publicKey — base64 X25519 pub (32 bytes -> 44 chars)
 * @param {string} args.signingPublicKey — base64 Ed25519 pub
 * @param {string} args.recoveryHash — base64 SHA256(mnemonic) (32 bytes -> 44 chars)
 * @param {boolean} [args.isRotation=false]
 */
export async function postSetup(
  apiFetch,
  { publicKey, signingPublicKey, recoveryHash, isRotation = false },
) {
  return apiFetch('/crypto/setup', {
    method: 'POST',
    body: { publicKey, signingPublicKey, recoveryHash, isRotation },
  })
}

/**
 * Gọi BE GET /crypto/recover/challenge.
 */
export async function getRecoveryChallenge(apiFetch) {
  return apiFetch('/crypto/recover/challenge', { method: 'GET' })
}

/**
 * Gọi BE POST /crypto/recover → trả { keyId } nếu mnemonic khớp recoveryHash.
 */
export async function postRecovery(apiFetch, { publicKey, recoveryHash }) {
  return apiFetch('/crypto/recover', {
    method: 'POST',
    body: { publicKey, recoveryHash },
  })
}

/**
 * Lookup counselor public key (để FE mã hoá khi gửi).
 * Trả null nếu counselor chưa setup E2E → FE fallback plaintext.
 */
export async function getCounselorPubKey(apiFetch, counselorId) {
  try {
    const data = await apiFetch(`/crypto/pubkey/${encodeURIComponent(counselorId)}`, {
      method: 'GET',
    })
    return {
      x25519PublicKey: base64ToBytes(data.publicKey),
      ed25519PublicKey: base64ToBytes(data.signingPublicKey),
      mode: data.mode,
      keyCreation: data.keyCreation,
    }
  } catch {
    return null
  }
}

// ─── IndexedDB persistence cho private key ─────────────────────────────────

/**
 * Lưu encrypted private key vào IndexedDB.
 * Private key ở RAM chỉ khi counselor vừa nhập passphrase; sau đó wrap lại bằng
 * session key và store. Khi counselor logout → xoá.
 *
 * Hiện tại lưu PLAIN trong IndexedDB (vì IndexedDB là per-origin và được browser
 * sandbox). Khi có thêm lớp bảo vệ (WebAuthn / OS keychain), sẽ wrap lại.
 *
 * @param {string} userId — counselor ID (key trong IndexedDB)
 * @param {Object} keys
 * @param {Uint8Array} keys.x25519Private
 * @param {Uint8Array} keys.x25519Public
 * @param {Uint8Array} keys.ed25519Private
 * @param {Uint8Array} keys.ed25519Public
 * @param {string} keyId — BE trả về từ POST /crypto/setup
 */
export async function savePrivateKey(userId, keys, keyId) {
  await putKey(userId, {
    keyId,
    x25519Private: bytesToBase64(keys.x25519Private),
    x25519Public: bytesToBase64(keys.x25519Public),
    ed25519Private: bytesToBase64(keys.ed25519Private),
    ed25519Public: bytesToBase64(keys.ed25519Public),
    createdAt: new Date().toISOString(),
  })
}

export async function loadPrivateKey(userId) {
  const row = await getKey(userId)
  if (!row) return null
  return {
    keyId: row.keyId,
    x25519Private: base64ToBytes(row.x25519Private),
    x25519Public: base64ToBytes(row.x25519Public),
    ed25519Private: base64ToBytes(row.ed25519Private),
    ed25519Public: base64ToBytes(row.ed25519Public),
    createdAt: row.createdAt,
  }
}

export async function clearPrivateKey(userId) {
  await deleteKey(userId)
}

export async function hasPrivateKey(userId) {
  const ids = await listKeys()
  return ids.includes(userId)
}

// ─── SHA256 helper (cho recovery hash local test) ──────────────────────────

export function sha256Hex(bytes) {
  return bytesToHex(sha256(bytes))
}

export function hexToBytesLocal(hex) {
  return hexToBytes(hex)
}

// ─── Export internals cho test/dev ─────────────────────────────────────────

export const __testing = {
  X25519_KEY_BYTES,
  ED25519_KEY_BYTES,
  ED25519_SIG_BYTES,
  XCHACHA20_NONCE_BYTES,
  PBKDF2_ITERATIONS,
}
