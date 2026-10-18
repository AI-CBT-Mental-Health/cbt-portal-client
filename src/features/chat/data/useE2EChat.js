/**
 * @file useE2EChat — quản lý E2E encryption layer cho ChatThread.
 *
 * Phase 8 (PLAN-002 §8.4):
 * - Khi counselor (sender) đã setup E2E key (có private key trong IndexedDB)
 *   VÀ counterparty (client/counselor kia) cũng có public key registered
 *   → dùng encrypted path: ECDH + XChaCha20-Poly1305 + Ed25519 sign.
 * - Ngược lại → fallback plaintext (Phase 7).
 *
 * `pickSendStrategy(thread, currentUserId)` trả:
 *  - { kind: 'plaintext' }                                — không có key nào
 *  - { kind: 'encrypted', ...crypto }                     — cả 2 phía đều có key
 *
 * Tại sao tách hook riêng:
 *  - useChatSocket.js giữ nguyên tinh thần (REST + WS transport), không phụ
 *    thuộc crypto. ChatThread layer quyết định path.
 *  - Test riêng được crypto (đã round-trip 100% ở cryptoClient.test thủ công).
 */
import { useCallback, useEffect, useRef, useState } from 'react'

import { apiFetch } from '@/core/http/httpClient'
import {
  loadPrivateKey,
  getCounselorPubKey,
  encryptMessage,
  decryptMessage,
  verifySignature,
  hasPrivateKey,
} from '@/features/chat/domain/cryptoClient'

/**
 * @typedef {Object} PlaintextStrategy
 * @property {'plaintext'} kind
 *
 * @typedef {Object} EncryptedStrategy
 * @property {'encrypted'} kind
 * @property {{x25519Private: Uint8Array, ed25519Private: Uint8Array}} myKeys
 * @property {string} myPubkeyId
 * @property {Uint8Array} theirX25519Pub
 * @property {Uint8Array} theirEd25519Pub
 *
 * @typedef {PlaintextStrategy|EncryptedStrategy} SendStrategy
 */

/**
 * Xác định strategy gửi message cho 1 thread.
 *
 * Logic:
 *  1. Nếu current user là counselor VÀ có private key trong IndexedDB
 *     VÀ counterparty (thread.counselorId nếu current là client, ngược lại thread.clientId)
 *     có public key registered ở BE → encrypted.
 *  2. Ngược lại → plaintext.
 *
 * @param {Object} thread — { clientId, counselorId }
 * @param {string} currentUserId
 * @returns {Promise<SendStrategy>}
 */
export async function pickSendStrategy(thread, currentUserId) {
  if (!thread) return { kind: 'plaintext' }

  const isCounselor = thread.counselorId === currentUserId
  const isClient = thread.clientId === currentUserId
  if (!isCounselor && !isClient) return { kind: 'plaintext' }

  // Hiện tại chỉ counselor mới có E2E key (theo PLAN-002 — client không setup).
  // Nếu sau này mở rộng cho client, logic tương tự.
  if (!isCounselor) return { kind: 'plaintext' }

  const myKeys = await loadPrivateKey(currentUserId)
  if (!myKeys) return { kind: 'plaintext' }

  // counterparty = client (cùng thread). Client có public key chưa? Hiện không
  // (chỉ counselor register). Tạm thời: client không có pubKey → fallback plaintext.
  // TODO Phase 8.5+: mở rộng E2E cho client.
  const counterpartyId = thread.clientId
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
 * Hook trả về `send` function dùng được cho cả 2 mode (plaintext + encrypted).
 * Caller (`ChatThread`) chỉ cần gọi `send(body, clientMessageId)`.
 *
 * @param {Object} thread
 * @param {string} currentUserId
 * @param {Object} socket — socket.io socket instance (từ useChatSocket)
 * @param {boolean} connected
 */
export function useE2EChat(thread, currentUserId, socket, connected) {
  const [strategy, setStrategy] = useState(/** @type {SendStrategy} */ ({ kind: 'plaintext' }))

  // Lưu key đã fetch để tránh re-fetch khi re-render (thread reference mới
  // mỗi lần parent re-render dù content không đổi).
  const lastKeyRef = useRef(/** @type {string|null} */ (null))
  const threadId = thread?.id
  const key = thread && currentUserId ? `${threadId}|${currentUserId}` : null
  if (key !== lastKeyRef.current) {
    lastKeyRef.current = key
    if (!key) {
      setStrategy({ kind: 'plaintext' })
    } else {
      pickSendStrategy(thread, currentUserId).then(setStrategy)
    }
  }

  /**
   * Gửi 1 message — tự chọn plaintext hay encrypted theo strategy hiện tại.
   * @returns {boolean} true nếu đã emit
   */
  const send = useCallback(
    (body, clientMessageId) => {
      if (!socket || !connected) return false
      if (strategy.kind === 'plaintext') {
        socket.emit('message:send', { threadId: thread.id, body, clientMessageId })
        return true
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
      return true
    },
    [socket, connected, strategy, thread],
  )

  return { strategy, send }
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

  // Encrypted nhưng strategy = plaintext (counterparty chưa setup key) → không giải mải được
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
  return verifySignature(
    senderEd25519Pub,
    message.threadId,
    message.ciphertext,
    message.signature,
  )
}
