/**
 * @file cryptoClient.wrap.test — multi-recipient content key (envelope v2).
 *
 * Bảo đảm:
 * - CK sinh ngẫu nhiên 32 bytes.
 * - Wrap/unwrap vòng tròn với 3 người nhận.
 * - Người KHÔNG có wrap bị từ chối.
 * - Wrap của người A không mở được bằng private key của người B.
 * - Body mã hoá 1 lần, giống nhau cho mọi người nhận.
 */
import { ed25519, x25519 } from '@noble/curves/ed25519.js'
import { describe, expect, it } from 'vitest'

import {
  createContentKey,
  decryptForThread,
  decryptWithContentKey,
  encryptForThread,
  encryptWithContentKey,
  unwrapContentKey,
  wrapContentKeyFor,
  base64ToBytes,
  bytesToBase64,
} from './cryptoClient.js'

/** Sinh 1 cặp key X25519 + Ed25519 ngẫu nhiên (không cần passphrase). */
function makeUser() {
  const xPriv = x25519.utils.randomSecretKey()
  const edPriv = ed25519.utils.randomSecretKey()
  return {
    xPriv,
    edPriv,
    xPub: x25519.getPublicKey(xPriv),
    edPub: ed25519.getPublicKey(edPriv),
  }
}

const THREAD_ID = 'ct-thread-1'

describe('cryptoClient — content key (CK)', () => {
  it('createContentKey sinh key 32 bytes ngẫu nhiên', () => {
    const a = createContentKey()
    const b = createContentKey()
    expect(a.length).toBe(32)
    expect(b.length).toBe(32)
    expect(bytesToBase64(a)).not.toBe(bytesToBase64(b))
  })

  it('createContentKey trả về Uint8Array', () => {
    expect(createContentKey()).toBeInstanceOf(Uint8Array)
  })
})

describe('cryptoClient — wrap / unwrap content key', () => {
  it('wrap rồi unwrap trả lại đúng CK (1 người nhận)', () => {
    const recipient = makeUser()
    const ck = createContentKey()

    const wrap = wrapContentKeyFor({
      contentKey: ck,
      recipientPublicKey: recipient.xPub,
      threadId: THREAD_ID,
    })

    expect(wrap.ephemeralPubkey.length).toBe(32)
    expect(wrap.nonce.length).toBe(24)
    expect(wrap.wrappedKey.length).toBeGreaterThan(32)

    const recovered = unwrapContentKey({
      wrap,
      myPrivateKey: recipient.xPriv,
      threadId: THREAD_ID,
    })
    expect(bytesToBase64(recovered)).toBe(bytesToBase64(ck))
  })

  it('vòng tròn 3 người nhận: mỗi người gỡ được CK giống nhau', () => {
    const r1 = makeUser()
    const r2 = makeUser()
    const r3 = makeUser()
    const ck = createContentKey()

    const recipients = [r1, r2, r3].map((u) => ({
      userId: `u-${bytesToBase64(u.xPub).slice(0, 4)}`,
      keyId: 'key-1',
      publicKey: u.xPub,
    }))

    const wraps = recipients.map((r) =>
      wrapContentKeyFor({
        contentKey: ck,
        recipientPublicKey: r.publicKey,
        threadId: THREAD_ID,
      }),
    )

    // Ephemeral key phải KHÁC NHAU cho mỗi người nhận.
    expect(bytesToBase64(wraps[0].ephemeralPubkey)).not.toBe(
      bytesToBase64(wraps[1].ephemeralPubkey),
    )
    expect(bytesToBase64(wraps[1].ephemeralPubkey)).not.toBe(
      bytesToBase64(wraps[2].ephemeralPubkey),
    )

    const recovered = [r1, r2, r3].map((u, i) =>
      bytesToBase64(
        unwrapContentKey({ wrap: wraps[i], myPrivateKey: u.xPriv, threadId: THREAD_ID }),
      ),
    )
    expect(new Set(recovered).size).toBe(1)
    expect(recovered[0]).toBe(bytesToBase64(ck))
  })

  it('wrap của người A KHÔNG mở được bằng private key của người B', () => {
    const a = makeUser()
    const b = makeUser()
    const ck = createContentKey()

    const wrap = wrapContentKeyFor({
      contentKey: ck,
      recipientPublicKey: a.xPub,
      threadId: THREAD_ID,
    })

    expect(() => unwrapContentKey({ wrap, myPrivateKey: b.xPriv, threadId: THREAD_ID })).toThrow()
  })

  it('unwrap sai threadId → throw (HKDF salt ràng buộc)', () => {
    const recipient = makeUser()
    const ck = createContentKey()
    const wrap = wrapContentKeyFor({
      contentKey: ck,
      recipientPublicKey: recipient.xPub,
      threadId: THREAD_ID,
    })

    expect(() =>
      unwrapContentKey({ wrap, myPrivateKey: recipient.xPriv, threadId: 'ct-khac' }),
    ).toThrow()
  })

  it('unwrap với wrap không tồn tại → throw', () => {
    const recipient = makeUser()
    expect(() =>
      unwrapContentKey({ wrap: null, myPrivateKey: recipient.xPriv, threadId: THREAD_ID }),
    ).toThrow(/Không có wrap/)
  })
})

describe('cryptoClient — encryptForThread / decryptForThread', () => {
  it('vòng tròn 3 người nhận: cả 3 đọc được cùng 1 body', () => {
    const sender = makeUser()
    const r1 = makeUser()
    const r2 = makeUser()
    const r3 = makeUser()
    const plaintext = 'Xin chào, đây là nội dung mã hoá đầu-cuối.'

    const recipients = [
      { userId: 'u1', keyId: 'k1', publicKey: r1.xPub },
      { userId: 'u2', keyId: 'k2', publicKey: r2.xPub },
      { userId: 'u3', keyId: 'k3', publicKey: r3.xPub },
    ]

    const envelope = encryptForThread({
      myPrivateKey: sender.xPriv,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext,
      recipients,
      senderPubkeyId: 'sender-key',
    })

    expect(envelope.envelopeVersion).toBe(2)
    expect(envelope.senderPubkeyId).toBe('sender-key')
    expect(envelope.wraps).toHaveLength(3)

    // Body ciphertext GIỐNG NHAU cho mọi người nhận (mã hoá 1 lần).
    expect(envelope.contentCiphertext).toBeTruthy()

    const privs = [r1, r2, r3]
    envelope.wraps.forEach((w, i) => {
      const text = decryptForThread({
        myPrivateKey: privs[i].xPriv,
        threadId: THREAD_ID,
        contentCiphertext: envelope.contentCiphertext,
        nonce: envelope.nonce,
        wrap: {
          ephemeralPubkey: base64ToBytes(w.ephemeralPubkey),
          nonce: base64ToBytes(w.nonce),
          wrappedKey: base64ToBytes(w.wrappedKey),
        },
      })
      expect(text).toBe(plaintext)
    })
  })

  it('người nhận KHÔNG có wrap bị từ chối', () => {
    const sender = makeUser()
    const r1 = makeUser()
    const outsider = makeUser()

    const envelope = encryptForThread({
      myPrivateKey: sender.xPriv,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext: 'nội dung riêng',
      recipients: [{ userId: 'u1', keyId: 'k1', publicKey: r1.xPub }],
      senderPubkeyId: 'sender-key',
    })

    expect(() =>
      decryptForThread({
        myPrivateKey: outsider.xPriv,
        threadId: THREAD_ID,
        contentCiphertext: envelope.contentCiphertext,
        nonce: envelope.nonce,
        wrap: null,
      }),
    ).toThrow(/không có quyền xem/)
  })

  it('người nhận có wrap của người khác vẫn không đọc được body', () => {
    const sender = makeUser()
    const r1 = makeUser()
    const r2 = makeUser()

    const envelope = encryptForThread({
      myPrivateKey: sender.xPriv,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext: 'nội dung riêng',
      recipients: [{ userId: 'u1', keyId: 'k1', publicKey: r1.xPub }],
      senderPubkeyId: 'sender-key',
    })

    const wrapOfR1 = envelope.wraps[0]
    expect(() =>
      decryptForThread({
        myPrivateKey: r2.xPriv,
        threadId: THREAD_ID,
        contentCiphertext: envelope.contentCiphertext,
        nonce: envelope.nonce,
        wrap: {
          ephemeralPubkey: base64ToBytes(wrapOfR1.ephemeralPubkey),
          nonce: base64ToBytes(wrapOfR1.nonce),
          wrappedKey: base64ToBytes(wrapOfR1.wrappedKey),
        },
      }),
    ).toThrow()
  })

  it('mỗi tin nhắn có ciphertext khác nhau (nonce ngẫu nhiên)', () => {
    const sender = makeUser()
    const r1 = makeUser()
    const args = {
      myPrivateKey: sender.xPriv,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext: 'cùng nội dung',
      recipients: [{ userId: 'u1', keyId: 'k1', publicKey: r1.xPub }],
      senderPubkeyId: 'sender-key',
    }
    const a = encryptForThread(args)
    const b = encryptForThread(args)
    expect(a.contentCiphertext).not.toBe(b.contentCiphertext)
    expect(a.nonce).not.toBe(b.nonce)
  })

  it('không có người nhận → throw', () => {
    const sender = makeUser()
    expect(() =>
      encryptForThread({
        myPrivateKey: sender.xPriv,
        mySigningPrivateKey: sender.edPriv,
        threadId: THREAD_ID,
        plaintext: 'x',
        recipients: [],
        senderPubkeyId: 'sender-key',
      }),
    ).toThrow(/người nhận/)
  })
})

describe('cryptoClient — encryptWithContentKey / decryptWithContentKey', () => {
  it('vòng tròn với CK trực tiếp', () => {
    const sender = makeUser()
    const ck = createContentKey()
    const body = encryptWithContentKey({
      contentKey: ck,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext: 'xin chào',
    })
    expect(body.signature).toBeTruthy()

    const text = decryptWithContentKey({
      contentKey: ck,
      threadId: THREAD_ID,
      contentCiphertext: body.contentCiphertext,
      nonce: body.nonce,
    })
    expect(text).toBe('xin chào')
  })

  it('giải mã sai CK → throw', () => {
    const sender = makeUser()
    const ck = createContentKey()
    const body = encryptWithContentKey({
      contentKey: ck,
      mySigningPrivateKey: sender.edPriv,
      threadId: THREAD_ID,
      plaintext: 'xin chào',
    })
    expect(() =>
      decryptWithContentKey({
        contentKey: createContentKey(),
        threadId: THREAD_ID,
        contentCiphertext: body.contentCiphertext,
        nonce: body.nonce,
      }),
    ).toThrow()
  })

  it('content key sai độ dài → throw', () => {
    expect(() =>
      encryptWithContentKey({
        contentKey: new Uint8Array(16),
        mySigningPrivateKey: makeUser().edPriv,
        threadId: THREAD_ID,
        plaintext: 'x',
      }),
    ).toThrow(/32 bytes/)
  })
})
