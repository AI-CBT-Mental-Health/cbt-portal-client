/**
 * @file useE2EChat.test — fail-closed send path (vault đang khoá).
 *
 * Kịch bản: sau khi reload trang, vault bị khoá nên private key không còn
 * trong RAM. Trước đây send path âm thầm hạ xuống plaintext → tin tưởng là
 * mã hoá nhưng thực ra server nhận plaintext. Nay phải trả strategy
 * `locked` và KHÔNG emit gì.
 *
 * Lưu ý: thread `supervision` (client ↔ giám sát viên) CŨNG được mã hoá
 * đầu-cuối (quyết định sản phẩm) → strategy `locked` áp dụng cho cả 2 loại
 * thread.
 */
/* global Buffer */
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { pickSendStrategy, useE2EChat } from './useE2EChat'

const apiFetch = vi.fn()
const loadPrivateKey = vi.fn()
const getCounselorPubKey = vi.fn()
const hasVault = vi.fn()
const isVaultUnlocked = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
}))

vi.mock('@/features/chat/domain/cryptoClient', () => ({
  loadPrivateKey: (...args) => loadPrivateKey(...args),
  getCounselorPubKey: (...args) => getCounselorPubKey(...args),
  base64ToBytes: (b64) => new Uint8Array(Buffer.from(b64, 'base64')),
  encryptForThread: vi.fn(() => ({
    envelopeVersion: 2,
    senderPubkeyId: 'key-1',
    contentCiphertext: 'ct',
    nonce: 'nonce',
    signature: 'sig',
    wraps: [],
  })),
  encryptMessage: vi.fn(() => ({
    ciphertext: 'ct',
    nonce: 'nonce',
    signature: 'sig',
  })),
  decryptMessage: vi.fn(() => 'plain'),
  decryptForThread: vi.fn(() => 'plain'),
  verifySignature: vi.fn(() => true),
}))

vi.mock('@/features/chat/domain/keyVault', () => ({
  hasVault: (...args) => hasVault(...args),
  isVaultUnlocked: (...args) => isVaultUnlocked(...args),
}))

const THREAD = {
  id: 't-1',
  clientId: 'client-1',
  counselorId: 'counselor-1',
  kind: 'care',
}

const MY_KEYS = {
  x25519Private: new Uint8Array(32).fill(1),
  ed25519Private: new Uint8Array(32).fill(2),
}

/** Response của `GET /crypto/thread/:id/recipients`. */
const RECIPIENTS_RESPONSE = {
  recipients: [
    {
      userId: 'counselor-1',
      keyId: 'key-1',
      publicKey: Buffer.from(new Uint8Array(32).fill(3)).toString('base64'),
      signingPublicKey: Buffer.from(new Uint8Array(32).fill(4)).toString('base64'),
    },
    {
      userId: 'client-1',
      keyId: 'key-2',
      publicKey: Buffer.from(new Uint8Array(32).fill(5)).toString('base64'),
      signingPublicKey: Buffer.from(new Uint8Array(32).fill(6)).toString('base64'),
    },
  ],
  expectedUserIds: ['counselor-1', 'client-1'],
}

/** apiFetch mock: phân tuyến theo path. */
function routeApiFetch(overrides = {}) {
  apiFetch.mockImplementation(async (path) => {
    if (path === '/crypto/me') return overrides.hasKey ?? { hasKey: true }
    if (path.includes('/recipients')) return overrides.recipients ?? RECIPIENTS_RESPONSE
    return {}
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue({ hasKey: false })
  hasVault.mockResolvedValue(false)
  isVaultUnlocked.mockReturnValue(false)
  loadPrivateKey.mockResolvedValue(null)
  getCounselorPubKey.mockResolvedValue(null)
})

describe('pickSendStrategy — phân biệt 3 trạng thái', () => {
  it('phòng eLearning gửi trực tiếp dù kho khóa đang khóa', async () => {
    hasVault.mockResolvedValue(true)
    apiFetch.mockResolvedValue({ hasKey: true })
    expect(
      await pickSendStrategy({ ...THREAD, encryptionMode: 'plaintext' }, 'counselor-1'),
    ).toEqual({ kind: 'plaintext', reason: 'learning-session' })
    expect(apiFetch).not.toHaveBeenCalled()
    expect(hasVault).not.toHaveBeenCalled()
  })
  it('locked khi có vault record local nhưng chưa mở khoá', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: true })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('locked')
    expect(strategy.reason).toBe('vault-locked')
  })

  it('locked khi server báo có key nhưng vault local không tồn tại (thiết bị khác)', async () => {
    hasVault.mockResolvedValue(false)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: true })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('locked')
    expect(strategy.reason).toBe('missing-local-key')
  })

  it('plaintext khi user không có key nào (chưa setup)', async () => {
    hasVault.mockResolvedValue(false)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: false })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('plaintext')
  })

  it('plaintext khi server lỗi và không có vault local (không biết thì không khoá)', async () => {
    hasVault.mockResolvedValue(false)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockRejectedValue(new Error('network down'))

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('plaintext')
  })

  it('encrypted khi vault đã mở khoá và phía bên kia có public key', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(true)
    routeApiFetch({ hasKey: { hasKey: true } })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'key-1' })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('encrypted')
    expect(strategy.myPubkeyId).toBe('key-1')
    expect(strategy.recipients).toHaveLength(2)
    expect(strategy.recipients[0].publicKey).toBeInstanceOf(Uint8Array)
  })

  it('allows an observer with unlocked keys to decrypt only and blocks sending', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(true)
    routeApiFetch({ hasKey: { hasKey: true } })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'observer-key' })
    const strategy = await pickSendStrategy(THREAD, 'observer-1')
    expect(strategy.kind).toBe('encrypted')
    expect(strategy.readOnly).toBe(true)
    expect(strategy.recipients).toEqual([])
    const socket = { emit: vi.fn() }
    const { result } = renderHook(() => useE2EChat(THREAD, 'observer-1', socket, true))
    await waitFor(() => expect(result.current.strategy.readOnly).toBe(true))
    expect(result.current.send('forbidden', 'm1').ok).toBe(false)
    expect(socket.emit).not.toHaveBeenCalled()
  })

  it('thread giám sát CŨNG được mã hoá đầu-cuối (client ↔ giám sát viên)', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(true)
    routeApiFetch({
      hasKey: { hasKey: true },
      recipients: {
        recipients: [
          {
            userId: 'client-1',
            keyId: 'key-2',
            publicKey: Buffer.from(new Uint8Array(32).fill(5)).toString('base64'),
          },
          {
            userId: 'sup-1',
            keyId: 'key-3',
            publicKey: Buffer.from(new Uint8Array(32).fill(7)).toString('base64'),
          },
        ],
        expectedUserIds: ['client-1', 'sup-1'],
      },
    })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'key-1' })

    const strategy = await pickSendStrategy(
      { ...THREAD, kind: 'supervision', counselorId: null, supervisorId: 'sup-1' },
      'client-1',
    )

    expect(strategy.kind).toBe('encrypted')
  })

  it('plaintext tạm thời khi phía bên kia chưa có key (reason peer-no-key)', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(true)
    routeApiFetch({
      hasKey: { hasKey: true },
      recipients: {
        recipients: [
          {
            userId: 'counselor-1',
            keyId: 'key-1',
            publicKey: Buffer.from(new Uint8Array(32).fill(3)).toString('base64'),
          },
        ],
        expectedUserIds: ['counselor-1', 'client-1'],
      },
    })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'key-1' })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('plaintext')
    expect(strategy.reason).toBe('peer-no-key')
  })
})

describe('useE2EChat — send fail-closed', () => {
  function makeSocket() {
    return { emit: vi.fn() }
  }

  it('strategy là locked khi vault có record nhưng chưa mở khoá', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: true })

    const { result } = renderHook(() => useE2EChat(THREAD, 'counselor-1', makeSocket(), true))

    await waitFor(() => expect(result.current.strategy.kind).toBe('locked'))
  })

  it('send() KHÔNG emit message:send khi đang locked', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: true })

    const socket = makeSocket()
    const { result } = renderHook(() => useE2EChat(THREAD, 'counselor-1', socket, true))

    await waitFor(() => expect(result.current.strategy.kind).toBe('locked'))

    let outcome
    act(() => {
      outcome = result.current.send('xin chào', 'cm-1')
    })

    expect(outcome).toEqual({ ok: false, status: 'locked' })
    expect(socket.emit).not.toHaveBeenCalled()
  })

  it('send() emit plaintext khi user thật sự chưa có key', async () => {
    hasVault.mockResolvedValue(false)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: false })

    const socket = makeSocket()
    const { result } = renderHook(() => useE2EChat(THREAD, 'counselor-1', socket, true))

    await waitFor(() => expect(result.current.strategy.kind).toBe('plaintext'))

    let outcome
    act(() => {
      outcome = result.current.send('xin chào', 'cm-1')
    })

    expect(outcome).toEqual({ ok: true, status: 'sent' })
    expect(socket.emit).toHaveBeenCalledWith('message:send', {
      threadId: 't-1',
      body: 'xin chào',
      clientMessageId: 'cm-1',
    })
  })

  it('send() emit envelope v2 (multi-recipient) khi strategy là encrypted', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(true)
    routeApiFetch({ hasKey: { hasKey: true } })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'key-1' })

    const socket = makeSocket()
    const { result } = renderHook(() => useE2EChat(THREAD, 'counselor-1', socket, true))

    await waitFor(() => expect(result.current.strategy.kind).toBe('encrypted'))

    let outcome
    act(() => {
      outcome = result.current.send('xin chào', 'cm-2')
    })

    expect(outcome).toEqual({ ok: true, status: 'sent' })
    const [event, payload] = socket.emit.mock.calls[0]
    expect(event).toBe('message:send')
    expect(payload.clientMessageId).toBe('cm-2')
    expect(payload.envelope.envelopeVersion).toBe(2)
    expect(payload.envelope.contentCiphertext).toBe('ct')
    expect(payload.envelope.wraps).toEqual([])
  })
})
