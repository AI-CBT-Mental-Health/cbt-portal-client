/**
 * @file useE2EChat.test — fail-closed send path (vault đang khoá).
 *
 * Kịch bản: sau khi reload trang, vault bị khoá nên private key không còn
 * trong RAM. Trước đây send path âm thầm hạ xuống plaintext → tin tưởng là
 * mã hoá nhưng thực ra server nhận plaintext. Nay phải trả strategy
 * `locked` và KHÔNG emit gì.
 */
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
  encryptMessage: vi.fn(() => ({
    ciphertext: 'ct',
    nonce: 'nonce',
    signature: 'sig',
  })),
  decryptMessage: vi.fn(() => 'plain'),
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

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue({ hasKey: false })
  hasVault.mockResolvedValue(false)
  isVaultUnlocked.mockReturnValue(false)
  loadPrivateKey.mockResolvedValue(null)
  getCounselorPubKey.mockResolvedValue(null)
})

describe('pickSendStrategy — phân biệt 3 trạng thái', () => {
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
    apiFetch.mockResolvedValue({ hasKey: true })
    loadPrivateKey.mockResolvedValue({ ...MY_KEYS, keyId: 'key-1' })
    getCounselorPubKey.mockResolvedValue({
      x25519PublicKey: new Uint8Array(32).fill(3),
      ed25519PublicKey: new Uint8Array(32).fill(4),
    })

    const strategy = await pickSendStrategy(THREAD, 'counselor-1')

    expect(strategy.kind).toBe('encrypted')
    expect(strategy.myPubkeyId).toBe('key-1')
    expect(strategy.theirX25519Pub).toBeInstanceOf(Uint8Array)
  })

  it('thread giám sát không bị khoá (giữ nguyên hành vi plaintext)', async () => {
    hasVault.mockResolvedValue(true)
    isVaultUnlocked.mockReturnValue(false)
    apiFetch.mockResolvedValue({ hasKey: true })

    const strategy = await pickSendStrategy(
      { ...THREAD, kind: 'supervision', counselorId: null, supervisorId: 'sup-1' },
      'client-1',
    )

    expect(strategy.kind).toBe('plaintext')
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
})
