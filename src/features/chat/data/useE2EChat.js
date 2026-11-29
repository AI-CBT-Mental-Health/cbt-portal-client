/**
 * @file useE2EChat — quản lý E2E encryption layer cho ChatThread.
 *
 * ## Mô hình multi-recipient (envelope v2)
 *
 * Sender sinh 1 **content key (CK)** ngẫu nhiên cho mỗi tin nhắn, mã hoá
 * plaintext ĐÚNG 1 LẦN bằng CK (XChaCha20-Poly1305, AAD = threadId), rồi
 * **wrap** CK riêng cho từng người nhận:
 *
 *   wrappingKey = HKDF(X25519(myPriv, recipientPub), salt=threadId,
 *                      info='cbt-chat/v1/wrap')
 *
 * Nhờ vậy thêm/bớt người đọc KHÔNG phải mã hoá lại body, và server chỉ giữ
 * CK ở dạng đã wrap → KHÔNG derive được CK.
 *
 * ## Người nhận
 *
 * - 2 thành viên thread (client ↔ bác sĩ, hoặc client ↔ giám sát viên).
 * - Supervisor được phân công (lớp escrow/compliance) — xem `GET
 *   /crypto/thread/:id/recipients`.
 *
 * ## FAIL-CLOSED
 *
 * Sau khi reload trang, vault bị khoá nên private key không còn trong RAM.
 * Lúc đó KHÔNG được gửi plaintext — `SendStrategy` là discriminated union:
 *
 *   `pickSendStrategy(thread, currentUserId)` trả:
 *  - { kind: 'plaintext' }   — user thật sự KHÔNG có E2E key (chưa setup),
 *                               hoặc bạn kia chưa có key (chưa thể mã hoá).
 *  - { kind: 'locked' }      — user CÓ key nhưng private key chưa mở khoá
 *                               trong RAM → KHÔNG được gửi plaintext.
 *  - { kind: 'encrypted' }   — có thể mã hoá đa người nhận.
 */
import { useCallback, useEffect, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import {
  loadPrivateKey,
  encryptForThread,
  decryptForThread,
  decryptMessage,
  base64ToBytes,
  verifySignature,
} from '@/features/chat/domain/cryptoClient'
import { hasVault, isVaultUnlocked } from '@/features/chat/domain/keyVault'

/**
 * @typedef {Object} PlaintextStrategy
 * @property {'plaintext'} kind
 * @property {'no-key'|'peer-no-key'} reason
 *   - `no-key` — user chưa thiết lập E2E key (chưa mã hoá được).
 *   - `peer-no-key` — user ĐÃ có key nhưng phía bên kia chưa có → plaintext
 *     TẠM THỜI (nhãn "Chưa mã hoá"), sẽ được mã hoá khi bên kia setup key.
 *
 * @typedef {Object} LockedStrategy
 * @property {'locked'} kind
 * @property {'vault-locked'|'missing-local-key'} reason
 *
 * @typedef {Object} PendingStrategy
 * @property {'pending'} kind
 *
 * @typedef {Object} RecipientInfo
 * @property {string} userId
 * @property {string} keyId
 * @property {Uint8Array} publicKey
 *
 * @typedef {Object} EncryptedStrategy
 * @property {'encrypted'} kind
 * @property {{x25519Private: Uint8Array, ed25519Private: Uint8Array}} myKeys
 * @property {string} myPubkeyId
 * @property {RecipientInfo[]} recipients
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
 * Lấy danh sách người nhận (kèm public key) mà sender nên wrap CK cho.
 *
 * @param {string} threadId
 * @returns {Promise<{recipients: RecipientInfo[], expectedUserIds: string[]}|null>}
 */
async function fetchRecipients(threadId) {
  if (!threadId) return null
  try {
    const data = await apiFetch(`/crypto/thread/${encodeURIComponent(threadId)}/recipients`, {
      method: 'GET',
    })
    const recipients = (data?.recipients ?? []).map((r) => ({
      userId: r.userId,
      keyId: r.keyId,
      publicKey: base64ToBytes(r.publicKey),
    }))
    return { recipients, expectedUserIds: data?.expectedUserIds ?? [] }
  } catch {
    return null
  }
}

/**
 * Xác định strategy gửi message cho 1 thread.
 *
 * Logic:
 *  1. Không phải thành viên → plaintext.
 *  2. Server báo user đã có E2E key (`GET /crypto/me`) HOẶC vault local đã có
 *     record, nhưng private key CHƯA mở khoá trong RAM → `locked`
 *     (fail-closed: không gửi plaintext).
 *  3. Vault mở khoá → lấy private key.
 *  4. Danh sách người nhận từ `GET /crypto/thread/:id/recipients`; nếu bạn kia
 *     (thành viên còn lại) chưa có public key → `plaintext` (chưa thể mã hoá,
 *     chưa phải lỗi khoá) → tin gửi sẽ có nhãn "Chưa mã hoá".
 *  5. Còn lại → `encrypted`.
 *
 * @param {Object} thread — { id, clientId, counselorId, supervisorId, kind }
 * @param {string} currentUserId
 * @returns {Promise<SendStrategy>}
 */
export async function pickSendStrategy(thread, currentUserId) {
  if (thread?.encryptionMode === 'plaintext')
    return { kind: 'plaintext', reason: 'learning-session' }
  if (!thread) return { kind: 'plaintext', reason: 'no-key' }

  const isCounselor = thread.counselorId === currentUserId
  const isClient = thread.clientId === currentUserId
  const isSupervisor = thread.supervisorId === currentUserId
  const observer = !isCounselor && !isClient && !isSupervisor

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
    return { kind: 'plaintext', reason: 'no-key' }
  }

  const myKeys = await loadPrivateKey(currentUserId)
  if (!myKeys) return { kind: 'plaintext', reason: 'no-key' }

  // Observers can unwrap only messages for which the server grants their own wrap.
  // Reading does not grant sending rights or require the peer to be online/keyed.
  if (observer)
    return { kind: 'encrypted', myKeys, myPubkeyId: myKeys.keyId, recipients: [], readOnly: true }

  const recipientData = await fetchRecipients(thread.id)
  if (!recipientData || recipientData.recipients.length === 0) {
    return { kind: 'plaintext', reason: 'peer-no-key' }
  }

  // Bạn kia trong thread phải có key mới mã hoá được cho họ.
  const peerUserId = isClient
    ? thread.kind === 'supervision'
      ? thread.supervisorId
      : thread.counselorId
    : thread.clientId
  const peerHasKey = recipientData.recipients.some((r) => r.userId === peerUserId)
  if (!peerHasKey) return { kind: 'plaintext', reason: 'peer-no-key' }

  return {
    kind: 'encrypted',
    myKeys: {
      x25519Private: myKeys.x25519Private,
      ed25519Private: myKeys.ed25519Private,
    },
    myPubkeyId: myKeys.keyId,
    recipients: recipientData.recipients,
  }
}

/**
 * Hook trả về `send` function dùng được cho cả 3 mode
 * (plaintext + locked + encrypted).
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
  const supervisorId = thread?.supervisorId
  const threadKind = thread?.kind
  const encryptionMode = thread?.encryptionMode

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
      supervisorId,
      kind: threadKind,
      encryptionMode,
    }
    pickSendStrategy(snapshot, currentUserId).then((next) => {
      if (!cancelled) setStrategy(next)
    })
    return () => {
      cancelled = true
    }
  }, [
    threadId,
    currentUserId,
    clientId,
    counselorId,
    supervisorId,
    threadKind,
    encryptionMode,
    resolveToken,
  ])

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
    (body, clientMessageId, onAck) => {
      if (!socket || !connected || !thread || strategy.readOnly)
        return { ok: false, status: 'offline' }
      if (strategy.kind === 'locked') {
        return { ok: false, status: 'locked' }
      }
      if (strategy.kind === 'pending') {
        return { ok: false, status: 'pending' }
      }
      if (strategy.kind === 'plaintext') {
        socket.emit('message:send', { threadId: thread.id, body, clientMessageId }, onAck)
        return { ok: true, status: 'sent' }
      }

      // Envelope v2 — body mã hoá 1 lần, CK wrap riêng cho từng người nhận.
      const envelope = encryptForThread({
        myPrivateKey: strategy.myKeys.x25519Private,
        mySigningPrivateKey: strategy.myKeys.ed25519Private,
        threadId: thread.id,
        plaintext: body,
        recipients: strategy.recipients,
        senderPubkeyId: strategy.myPubkeyId,
      })

      socket.emit(
        'message:send',
        {
          threadId: thread.id,
          envelope,
          clientMessageId,
        },
        onAck,
      )
      return { ok: true, status: 'sent' }
    },
    [socket, connected, strategy, thread],
  )

  return { strategy, send, refreshStrategy }
}

/**
 * Đọc wrap CK của chính người gọi cho 1 tin nhắn.
 *
 * Server CHỈ trả wrap của người nhận hợp lệ (403 nếu không có) → không bao
 * giờ lộ wrap của user khác.
 *
 * @param {string} messageId
 * @returns {Promise<{ephemeralPubkey: Uint8Array, nonce: Uint8Array, wrappedKey: Uint8Array}|null>}
 */
export async function fetchMyWrap(messageId) {
  if (!messageId) return null
  try {
    const data = await apiFetch(`/chat/messages/${encodeURIComponent(messageId)}/wraps`, {
      method: 'GET',
    })
    const wrap = data?.wrap
    if (!wrap) return null
    return {
      ephemeralPubkey: base64ToBytes(wrap.ephemeralPubkey),
      nonce: base64ToBytes(wrap.nonce),
      wrappedKey: base64ToBytes(wrap.wrappedKey),
    }
  } catch {
    return null
  }
}

/**
 * Decrypt 1 message nhận được từ WS event `message:new`.
 *
 * Hỗ trợ cả 2 dạng envelope:
 * - **v2** (multi-recipient): dùng `wrap` (wrap CK của người gọi) để gỡ CK
 *   rồi giải mã body. `wrap` ưu tiên `explicitWrap` (do ChatThread tải về),
 *   sau đó mới tới `message.wrap` (server đính kèm sẵn).
 * - **v1** (legacy single-recipient): ECDH trực tiếp như trước.
 *
 * @param {Object} message — { ciphertext, nonce, senderPubkeyId, body, wrap, ... }
 * @param {SendStrategy} strategy
 * @param {string} myUserId
 * @param {Object} [explicitWrap] — wrap CK của người gọi (đã decode base64)
 * @returns {string|null} plaintext, hoặc null nếu không giải mã được
 */
export function decryptIncomingMessage(message, strategy, myUserId, explicitWrap) {
  // Plaintext message — trả về body luôn
  if (!message.ciphertext || !message.nonce) {
    return message.body ?? null
  }

  // Encrypted nhưng chưa có key dùng được (khoá / chưa setup) → không giải mã được
  if (strategy.kind !== 'encrypted') {
    return null
  }

  try {
    // Envelope v2 — có wrap CK riêng.
    const rawWrap = explicitWrap ?? message.wrap
    if (rawWrap) {
      return decryptForThread({
        myPrivateKey: strategy.myKeys.x25519Private,
        threadId: message.threadId,
        contentCiphertext: message.ciphertext,
        nonce: message.nonce,
        wrap: {
          ephemeralPubkey: base64ToBytes(rawWrap.ephemeralPubkey),
          nonce: base64ToBytes(rawWrap.nonce),
          wrappedKey: base64ToBytes(rawWrap.wrappedKey),
        },
      })
    }

    // Envelope v1 (legacy) — ECDH trực tiếp.
    const legacyPeer = strategy.recipients.find((r) => r.userId !== myUserId)
    if (!legacyPeer) return null
    const plaintext = decryptMessage({
      myPrivateKey: strategy.myKeys.x25519Private,
      theirPublicKey: legacyPeer.publicKey,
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
 * @param {Uint8Array} senderEd25519Pub — Ed25519 pub của sender
 * @returns {boolean}
 */
export function verifyMessageSignature(message, plaintext, senderEd25519Pub) {
  if (!message.signature) return true // plaintext → skip
  return verifySignature(senderEd25519Pub, message.threadId, message.ciphertext, message.signature)
}
