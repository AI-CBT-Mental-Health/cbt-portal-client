/**
 * @file useE2EChat — quản lý E2E encryption layer cho ChatThread.
 *
 * Phase 8 (PLAN-002 §8.4):
 * - Khi 2 phía của thread chăm sóc đều có E2E key → dùng encrypted path:
 *   ECDH + XChaCha20-Poly1305 + Ed25519 sign.
 * - Ngược lại → fallback plaintext (Phase 7).
 *
 * FAIL-CLOSED (bảo mật): sau khi reload trang, vault bị khoá nên private key
 * không còn trong RAM. Trước đây lúc đó send path âm thầm hạ xuống plaintext
 * → người dùng tưởng tin đã mã hoá nhưng thực ra server nhận plaintext.
 * Nay `SendStrategy` là discriminated union với 3 trạng thái thật:
 *
 *   `pickSendStrategy(thread, currentUserId)` trả:
 *  - { kind: 'plaintext' }   — user này thật sự KHÔNG có E2E key (chưa setup).
 *  - { kind: 'locked' }      — user CÓ key (server hoặc vault local) nhưng
 *                               private key chưa được mở khoá trong RAM.
 *                               → KHÔNG được gửi plaintext; UI phải bắt mở khoá.
 *  - { kind: 'encrypted', ...crypto } — cả 2 phía đều có key.
 *
 * Tại sao tách hook riêng:
 *  - useChatSocket.js giữ nguyên tinh thần (REST + WS transport), không phụ
 *    thuộc crypto. ChatThread layer quyết định path.
 *  - Test riêng được crypto (đã round-trip 100% ở cryptoClient.test thủ công).
 */
import { useCallback, useEffect, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import {
  loadPrivateKey,
  getCounselorPubKey,
  encryptMessage,
  decryptMessage,
  verifySignature,
} from '@/features/chat/domain/cryptoClient'
import { hasVault, isVaultUnlocked } from '@/features/chat/domain/keyVault'

/**
 * @typedef {Object} PlaintextStrategy
 * @property {'plaintext'} kind
 *
 * @typedef {Object} LockedStrategy
 * @property {'locked'} kind
 * @property {'vault-locked'|'missing-local-key'} reason
 *
 * @typedef {Object} PendingStrategy
 * @property {'pending'} kind
 *
 * @typedef {Object} EncryptedStrategy
 * @property {'encrypted'} kind
 * @property {{x25519Private: Uint8Array, ed25519Private: Uint8Array}} myKeys
 * @property {string} myPubkeyId
 * @property {Uint8Array} theirX25519Pub
 * @property {Uint8Array} theirEd25519Pub
 *
 * @typedef {PlaintextStrategy|LockedStrategy|PendingStrategy|EncryptedStrategy} SendStrategy
 */

/**
 * @typedef {'sent'|'locked'|'pending'|'offline'} SendStatus
 * @typedef {{ok: boolean, status: SendStatus}} SendResult
 */

/** Trạng thái trung gian khi strategy chưa xác định xong → fail-closed. */
const PENDING_STRATEGY = /** @type {PendingStrategy} */ ({ kind: 'pending' })

/**
 * Kiểm tra vault local có record cho user này không.
 *
 * Bọc try/catch: môi trường không có IndexedDB (SSR/test) → coi như "không
 * có vault local" thay vì làm vỡ cả luồng xác định strategy.
 *
 * @param {string} userId
 * @returns {Promise<boolean>}
 */
async function localVaultExists(userId) {
  try {
    return await hasVault(userId)
  } catch {
    return false
  }
}

/**
 * Hỏi server: user hiện tại đã có E2E key trên hệ thống chưa.
 *
 * Endpoint `GET /crypto/me` trả `{ hasKey: boolean, ... }`. Nếu request lỗi
 * (mất mạng, 404 do BE cũ) → trả `null` = "không biết" (KHÔNG suy đoán).
 *
 * @param {string} userId
 * @returns {Promise<boolean|null>}
 */
async function fetchServerKeyStatus(userId) {
  if (!userId) return null
  try {
    const data = await apiFetch('/crypto/me', { method: 'GET' })
    return Boolean(data?.hasKey)
  } catch {
    return null
  }
}

/**
 * Xác định strategy gửi message cho 1 thread.
 *
 * Logic (thread chăm sóc `care`, user là client hoặc counselor):
 *  1. Không phải thành viên → plaintext.
 *  2. Thread giám sát (`supervision`) → plaintext (giữ nguyên hành vi cũ).
 *  3. Server báo user đã có E2E key (`GET /crypto/me`) HOẶC vault local đã có
 *     record, nhưng private key CHƯA mở khoá trong RAM → `locked`
 *     (fail-closed: không gửi plaintext).
 *  4. Vault mở khoá → lấy private key; nếu phía bên kia chưa có public key
 *     → plaintext (chưa thể mã hoá, chưa phải lỗi khoá).
 *  5. Cả 2 phía có key → `encrypted`.
 *
 * @param {Object} thread — { clientId, counselorId, kind }
 * @param {string} currentUserId
 * @returns {Promise<SendStrategy>}
 */
export async function pickSendStrategy(thread, currentUserId) {
  if (!thread) return { kind: 'plaintext' }

  const isCounselor = thread.counselorId === currentUserId
  const isClient = thread.clientId === currentUserId
  if (!isCounselor && !isClient) return { kind: 'plaintext' }

  // Thread giám sát (client ↔ giám sát viên) không đi qua E2E key của
  // counselor → giữ nguyên hành vi plaintext cũ, KHÔNG khoá.
  if (thread.kind === 'supervision') return { kind: 'plaintext' }

  const [serverHasKey, vaultExists] = await Promise.all([
    fetchServerKeyStatus(currentUserId),
    localVaultExists(currentUserId),
  ])

  // Chưa mở khoá vault → không thể mã hoá. Nếu user thật sự có key (server
  // xác nhận hoặc vault local có record) thì đây là trạng thái "locked"
  // → tuyệt đối không gửi plaintext.
  if (!isVaultUnlocked(currentUserId)) {
    if (serverHasKey || vaultExists) {
      return {
        kind: 'locked',
        reason: vaultExists ? 'vault-locked' : 'missing-local-key',
      }
    }
    return { kind: 'plaintext' }
  }

  const myKeys = await loadPrivateKey(currentUserId)
  if (!myKeys) return { kind: 'plaintext' }

  // Phía bên kia của thread chăm sóc: client ↔ counselor.
  const counterpartyId = isCounselor ? thread.clientId : thread.counselorId
  if (!counterpartyId) return { kind: 'plaintext' }
  const theirKeys = await getCounselorPubKey(apiFetch, counterpartyId)
  if (!theirKeys) return { kind: 'plaintext' }

  return {
    kind: 'encrypted',
    myKeys: {
      x25519Private: myKeys.x25519Private,
      ed25519Private: myKeys.ed25519Private,
    },
    myPubkeyId: myKeys.keyId,
    theirX25519Pub: theirKeys.x25519PublicKey,
    theirEd25519Pub: theirKeys.ed25519PublicKey,
  }
}

/**
 * Hook trả về `send` function dùng được cho cả 3 mode
 * (plaintext + locked + encrypted).
 *
 * Caller (`ChatThread`) gọi `send(body, clientMessageId)` và đọc
 * `result.status` để biết đã gửi (`sent`) hay bị chặn vì vault khoá (`locked`).
 *
 * @param {Object} thread
 * @param {string} currentUserId
 * @param {Object} socket — socket.io socket instance (từ useChatSocket)
 * @param {boolean} connected
 * @returns {{strategy: SendStrategy, send: (body: string, clientMessageId: string) => SendResult, refreshStrategy: () => void}}
 */
export function useE2EChat(thread, currentUserId, socket, connected) {
  // Fail-closed: trước khi strategy được xác định xong, KHÔNG được gửi.
  const [strategy, setStrategy] = useState(/** @type {SendStrategy} */ (PENDING_STRATEGY))
  const [resolveToken, setResolveToken] = useState(0)

  const threadId = thread?.id
  const clientId = thread?.clientId
  const counselorId = thread?.counselorId
  const threadKind = thread?.kind

  useEffect(() => {
    // Không có thread/user → không xác định được strategy. Giữ nguyên
    // `pending` (fail-closed) thay vì setState trong effect.
    if (!threadId || !currentUserId) return
    let cancelled = false
    // Dựng lại object thread từ các giá trị nguyên thủy để effect không phụ
    // thuộc identity của object `thread` (parent tạo object mới mỗi render).
    const snapshot = {
      id: threadId,
      clientId,
      counselorId,
      kind: threadKind,
    }
    pickSendStrategy(snapshot, currentUserId).then((next) => {
      if (!cancelled) setStrategy(next)
    })
    return () => {
      cancelled = true
    }
    // `clientId`/`counselorId`/`kind` là điều kiện để strategy đúng khi
    // thread data về từ server (threadId có sẵn từ props).
  }, [threadId, currentUserId, clientId, counselorId, threadKind, resolveToken])

  /** Chạy lại việc xác định strategy (dùng sau khi mở khoá vault). */
  const refreshStrategy = useCallback(() => setResolveToken((n) => n + 1), [])

  /**
   * Gửi 1 message — tự chọn plaintext hay encrypted theo strategy hiện tại.
   *
   * FAIL-CLOSED: khi strategy là `locked` hoặc chưa xác định xong (`pending`)
   * → KHÔNG emit gì cả, trả `{ ok: false, status }` để caller bắt user mở
   * khoá vault.
   *
   * @param {string} body
   * @param {string} clientMessageId
   * @returns {SendResult}
   */
  const send = useCallback(
    (body, clientMessageId) => {
      if (!socket || !connected || !thread) return { ok: false, status: 'offline' }
      if (strategy.kind === 'locked') {
        return { ok: false, status: 'locked' }
      }
      if (strategy.kind === 'pending') {
        return { ok: false, status: 'pending' }
      }
      if (strategy.kind === 'plaintext') {
        socket.emit('message:send', { threadId: thread.id, body, clientMessageId })
        return { ok: true, status: 'sent' }
      }
      // Encrypted
      const env = encryptMessage({
        myPrivateKey: strategy.myKeys.x25519Private,
        mySigningPrivateKey: strategy.myKeys.ed25519Private,
        theirPublicKey: strategy.theirX25519Pub,
        threadId: thread.id,
        plaintext: body,
      })
      socket.emit('message:send', {
        threadId: thread.id,
        envelope: {
          ciphertext: env.ciphertext,
          nonce: env.nonce,
          senderPubkeyId: strategy.myPubkeyId,
          // signature di kem trong envelope, BE can de audit trail nhung hien
          // chua store (ciphertext du lai du). Signature FE-verify khi nhan.
          signature: env.signature,
        },
        clientMessageId,
      })
      return { ok: true, status: 'sent' }
    },
    [socket, connected, strategy, thread],
  )

  return { strategy, send, refreshStrategy }
}

/**
 * Decrypt 1 message nhận được từ WS event `message:new`.
 *
 * @param {Object} message — { ciphertext, nonce, senderPubkeyId, body, ... }
 * @param {SendStrategy} strategy
 * @param {string} myUserId
 * @returns {string|null} plaintext, hoặc null nếu không giải mã được / không phải encrypted
 */
export function decryptIncomingMessage(message, strategy, myUserId) {
  // Plaintext message (Phase 7) — trả về body luôn
  if (!message.ciphertext || !message.nonce) {
    return message.body ?? null
  }

  // Encrypted nhưng chưa có key dùng được (khoá / chưa setup) → không giải mã được
  if (strategy.kind !== 'encrypted') {
    return null
  }

  // Nếu mình là sender của message này (echo) — đã có plaintext sẵn (qua optimistic UI)
  // Nhưng optimistic UI chưa có → vẫn decrypt.
  try {
    const plaintext = decryptMessage({
      myPrivateKey: strategy.myKeys.x25519Private,
      theirPublicKey: strategy.theirX25519Pub,
      threadId: message.threadId,
      ciphertext: message.ciphertext,
      nonce: message.nonce,
      signature: message.signature,
    })
    return plaintext
  } catch (err) {
    console.error('[E2E] decrypt failed', err)
    return null
  }
}

/**
 * Verify signature của message sau khi decrypt (chống tampering).
 *
 * @param {Object} message
 * @param {string} plaintext
 * @param {Uint8Array} senderEd25519Pub — Ed25519 pub của sender (lấy từ CounselorKey.signingPublicKey)
 * @returns {boolean}
 */
export function verifyMessageSignature(message, plaintext, senderEd25519Pub) {
  if (!message.signature) return true // plaintext → skip
  return verifySignature(senderEd25519Pub, message.threadId, message.ciphertext, message.signature)
}
