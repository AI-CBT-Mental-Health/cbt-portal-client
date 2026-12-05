/**
 * @file ChatThread.validation.test — lỗi validate khi gửi tin dùng toast SweetAlert2.
 *
 * Yêu cầu: mọi thông báo trong UI phải đi qua `notify` (SweetAlert2 toast),
 * KHÔNG dùng `alert()` native của trình duyệt (chặn luồng, không style được,
 * không nhất quán với phần còn lại của app).
 *
 * BUG đã sửa: `handleSend` gọi `alert(validation.error)` khi tin rỗng / quá dài.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { ChatThread } from './ChatThread'

const apiFetch = vi.fn()
const sendMessage = vi.fn()
const hasVault = vi.fn()
const isVaultUnlocked = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
  httpClient: { post: vi.fn().mockResolvedValue({ id: 'file-1' }) },
}))

vi.mock('@/features/chat/domain/keyVault', () => ({
  hasVault: (...args) => hasVault(...args),
  isVaultUnlocked: (...args) => isVaultUnlocked(...args),
  unlockVault: vi.fn(),
  migrateLegacyVault: vi.fn(),
}))

vi.mock('@/features/chat/domain/cryptoClient', () => ({
  loadPrivateKey: vi.fn(),
  getCounselorPubKey: vi.fn(),
  encryptMessage: vi.fn(),
  decryptMessage: vi.fn(),
  verifySignature: vi.fn(() => true),
}))

vi.mock('../domain/voiceMessage', () => ({
  encryptVoice: vi.fn().mockResolvedValue({ content: new Uint8Array([1]), key: 'k', iv: 'iv' }),
  encodeVoiceMessage: (payload) => JSON.stringify(payload),
}))

const THREAD = {
  id: 't-1',
  clientId: 'client-1',
  counselorId: 'counselor-1',
  kind: 'care',
  clientAlias: 'AAA',
  counselorName: 'Cô Linh',
}

vi.mock('../data/useChatSocket.js', () => ({
  useChatThread: () => ({ data: THREAD }),
  useChatHistory: () => ({ data: { messages: [] }, isLoading: false }),
  useMarkThreadRead: () => ({ mutate: vi.fn() }),
  useChatSocket: () => ({
    connected: true,
    liveMessages: [],
    sendMessage,
    sendEncryptedMessage: vi.fn(),
    markRead: vi.fn(),
    emitTyping: vi.fn(),
    otherTyping: false,
    socket: { emit: vi.fn() },
    peerReadAt: null,
  }),
}))

vi.mock('../data/useSystemEvents.js', () => ({
  useSystemEvents: () => ({ data: [] }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'client-1', role: 'client' } }),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))

beforeEach(() => {
  vi.clearAllMocks()
  hasVault.mockResolvedValue(true)
  isVaultUnlocked.mockReturnValue(true)
  apiFetch.mockResolvedValue({})
  sendMessage.mockReturnValue(true)
  // jsdom không implement Element.scrollTo.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = function scrollTo() {}
  }
})

/**
 * Chờ strategy được xác định xong (`pickSendStrategy` chạy bất đồng bộ).
 *
 * Gõ tạm nội dung hợp lệ → nút gửi chỉ enable khi strategy là `encrypted`
 * hoặc `plaintext`. Sau đó xoá nội dung để test được cả nhánh "tin rỗng"
 * (nút gửi luôn disable khi input rỗng, nên phải kích hoạt bằng Enter).
 */
async function waitForComposer() {
  const input = screen.getByTestId('chat-input')
  fireEvent.change(input, { target: { value: 'x' } })
  await waitFor(() => expect(screen.getByTestId('chat-send-button')).not.toBeDisabled())
  fireEvent.change(input, { target: { value: '' } })
  return input
}

/** Gửi bằng Enter (bypass `canSend` để test được cả tin rỗng). */
function pressSend(input) {
  fireEvent.keyDown(input, { key: 'Enter', shiftKey: false })
}

describe('ChatThread — lỗi validate dùng toast SweetAlert2', () => {
  it('không dùng alert() native khi validate lỗi', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)
    const input = await waitForComposer()

    const nativeAlert = vi.spyOn(window, 'alert').mockImplementation(() => {})
    fireEvent.change(input, { target: { value: '   ' } })
    pressSend(input)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(nativeAlert).not.toHaveBeenCalled()
    nativeAlert.mockRestore()
  })

  it('tin rỗng → notify.error với thông điệp validator, không gửi tin', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)
    const input = await waitForComposer()

    fireEvent.change(input, { target: { value: '   ' } })
    pressSend(input)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toBe('Tin nhắn rỗng')
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('tin quá dài → notify.error với thông điệp validator, không gửi tin', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)
    const input = await waitForComposer()

    // Vượt MAX_MESSAGE_BODY_LENGTH (4000).
    fireEvent.change(input, { target: { value: 'a'.repeat(4001) } })
    pressSend(input)

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Tin nhắn quá dài/)
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('tin hợp lệ → không báo lỗi, vẫn gửi đi', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)
    const input = await waitForComposer()

    fireEvent.change(input, { target: { value: 'Xin chào bác sĩ' } })
    pressSend(input)

    await waitFor(() => expect(sendMessage).toHaveBeenCalledTimes(1))
    expect(notify.error).not.toHaveBeenCalled()
  })
})
