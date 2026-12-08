/**
 * @file ChatThread.unlock.test — fail-closed UX khi vault E2E đang khoá.
 *
 * Sau reload trang, vault bị khoá → private key không còn trong RAM. ChatThread
 * phải:
 *  1. hiện cổng mở khoá thay vì cho gửi,
 *  2. KHÔNG phát ra tin plaintext nào,
 *  3. hiện placeholder rõ ràng cho tin mã hoá chưa giải mã được.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatThread } from './ChatThread'

const apiFetch = vi.fn()
const sendMessage = vi.fn()
const socketEmit = vi.fn()
const hasVault = vi.fn()
const isVaultUnlocked = vi.fn()
const unlockVault = vi.fn()
const loadPrivateKey = vi.fn()
const getCounselorPubKey = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
}))

vi.mock('@/features/chat/domain/keyVault', () => ({
  hasVault: (...args) => hasVault(...args),
  isVaultUnlocked: (...args) => isVaultUnlocked(...args),
  unlockVault: (...args) => unlockVault(...args),
  migrateLegacyVault: vi.fn(),
}))

vi.mock('@/features/chat/domain/cryptoClient', () => ({
  loadPrivateKey: (...args) => loadPrivateKey(...args),
  getCounselorPubKey: (...args) => getCounselorPubKey(...args),
  encryptMessage: vi.fn(),
  decryptMessage: vi.fn(),
  verifySignature: vi.fn(() => true),
}))

const THREAD = {
  id: 't-1',
  clientId: 'client-1',
  counselorId: 'counselor-1',
  kind: 'care',
  clientAlias: 'AAA',
  counselorName: 'Bác sĩ Lan',
}

let historyMessages = []

vi.mock('../data/useChatSocket.js', () => ({
  useChatThread: () => ({ data: THREAD }),
  useChatHistory: () => ({ data: { messages: historyMessages }, isLoading: false }),
  useMarkThreadRead: () => ({ mutate: vi.fn() }),
  useChatSocket: () => ({
    connected: true,
    liveMessages: [],
    sendMessage,
    sendEncryptedMessage: vi.fn(),
    markRead: vi.fn(),
    emitTyping: vi.fn(),
    otherTyping: false,
    socket: { emit: socketEmit },
    peerReadAt: null,
  }),
}))

vi.mock('../data/useSystemEvents.js', () => ({
  useSystemEvents: () => ({ data: [] }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'counselor-1', role: 'therapist' } }),
}))

beforeEach(() => {
  vi.clearAllMocks()
  historyMessages = []
  hasVault.mockResolvedValue(true)
  isVaultUnlocked.mockReturnValue(false)
  apiFetch.mockResolvedValue({ hasKey: true })
  unlockVault.mockResolvedValue({})
  loadPrivateKey.mockResolvedValue(null)
  getCounselorPubKey.mockResolvedValue(null)
  // jsdom không implement Element.scrollTo.
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = function scrollTo() {}
  }
})

vi.mock('@/features/ai/ui/ContextAssistant', () => ({
  ContextAssistant: ({ capability, allowSharedText, onAccept }) => (
    <button onClick={() => onAccept('Bản nháp đã chọn')} data-testid="chat-ai-assistant">
      {capability}:{String(allowSharedText)}
    </button>
  ),
}))

describe('ChatThread — vault đang khoá (fail-closed)', () => {
  it('does not embed the removed AI drafting panel', async () => {
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)
    expect(screen.queryByText('Hỗ trợ soạn tin nhắn với AI')).toBeNull()
    expect(screen.queryByTestId('chat-ai-assistant')).toBeNull()
    expect(screen.getByTestId('chat-input')).toHaveValue('')
    expect(sendMessage).not.toHaveBeenCalled()
    expect(socketEmit).not.toHaveBeenCalledWith('message:send', expect.anything())
  })

  it('phòng eLearning gửi tin mà không hiện công cụ khóa', async () => {
    sendMessage.mockReturnValue(true)
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" learningRoom />)
    fireEvent.change(screen.getByTestId('chat-input'), {
      target: { value: 'Trao đổi trong phiên' },
    })
    await waitFor(() => expect(screen.getByTestId('chat-send-button')).not.toBeDisabled())
    expect(screen.queryByTestId('chat-unlock-gate')).toBeNull()
    expect(screen.queryByTestId('chat-key-button')).toBeNull()
    expect(screen.queryByTestId('chat-key-setup-banner')).toBeNull()
    fireEvent.click(screen.getByTestId('chat-send-button'))
    expect(sendMessage).toHaveBeenCalledWith('Trao đổi trong phiên', expect.any(String))
    expect(screen.getByRole('button', { name: 'Ghi âm tin nhắn' })).not.toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Biểu cảm, sticker và GIF' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sticker', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Sticker Vui vẻ' }))
    expect(sendMessage).toHaveBeenLastCalledWith(
      expect.stringContaining('chat-media'),
      expect.any(String),
    )
    expect(apiFetch).not.toHaveBeenCalled()
  })
  it('directs a browser without local keys to recovery and keeps sending blocked', async () => {
    hasVault.mockResolvedValue(false)
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)

    expect(await screen.findByTestId('chat-key-recovery-flow')).toBeTruthy()
    expect(screen.queryByTestId('chat-unlock-input')).toBeNull()
    expect(screen.getByTestId('chat-locked-hint')).toHaveTextContent(
      'Khôi phục khóa mã hóa để gửi tin',
    )
    expect(screen.getByTestId('chat-send-button')).toBeDisabled()
    expect(sendMessage).not.toHaveBeenCalled()
  })

  it('hiện cổng mở khoá và gợi ý tiếng Việt, không cho gửi plaintext', async () => {
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)

    await waitFor(() => expect(screen.getByTestId('chat-unlock-gate')).toBeTruthy())
    expect(screen.getByTestId('chat-locked-hint').textContent).toContain(
      'Nhập mật khẩu mã hoá để gửi tin',
    )
    expect(screen.getByTestId('chat-send-button')).toBeDisabled()
  })

  it('mở phục hồi và tạo PIN mới ngay từ cổng mở khóa', async () => {
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)
    await waitFor(() => expect(screen.getByTestId('chat-unlock-gate')).toBeTruthy())
    fireEvent.click(screen.getByRole('button', { name: 'Quên PIN / mật khẩu?' }))
    fireEvent.click(screen.getByRole('button', { name: 'Dùng bộ mã khôi phục' }))
    expect(screen.getByTestId('chat-key-recovery-flow')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tạo khóa và PIN mới' }))
    expect(screen.queryByTestId('chat-key-recovery-flow')).toBeNull()
    expect(screen.getByText(/tin nhắn được mã hóa bằng khóa cũ/i)).toBeTruthy()
  })

  it('gõ tin rồi bấm gửi → KHÔNG phát ra message:send nào', async () => {
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)

    await waitFor(() => expect(screen.getByTestId('chat-unlock-gate')).toBeTruthy())

    fireEvent.change(screen.getByTestId('chat-input'), { target: { value: 'xin chào' } })
    fireEvent.click(screen.getByTestId('chat-send-button'))

    expect(sendMessage).not.toHaveBeenCalled()
    expect(socketEmit).not.toHaveBeenCalled()
  })

  it('tin mã hoá chưa giải mã được hiện placeholder mở khoá, không phải chuỗi lỗi', async () => {
    historyMessages = [
      {
        id: 'm-1',
        threadId: 't-1',
        senderId: 'client-1',
        senderRole: 'client',
        ciphertext: 'Y2lwaGVy',
        nonce: 'bm9uY2U=',
        body: null,
        createdAt: new Date().toISOString(),
      },
    ]

    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)

    await waitFor(() => expect(screen.getByTestId('chat-unlock-gate')).toBeTruthy())
    expect(screen.getByText('Tin nhắn mã hoá — mở khoá để xem')).toBeTruthy()
    expect(screen.queryByText('[Không giải mã được]')).toBeNull()
  })

  it('mở khoá thành công → cổng mở khoá biến mất, composer hoạt động lại', async () => {
    render(<ChatThread threadId="t-1" currentUserId="counselor-1" authToken={null} />)

    await waitFor(() => expect(screen.getByTestId('chat-unlock-gate')).toBeTruthy())

    // Mở khoá thành công → vault giờ unlocked, strategy chạy lại.
    isVaultUnlocked.mockReturnValue(true)
    fireEvent.change(screen.getByLabelText('PIN 6 số hoặc mật khẩu cũ'), {
      target: { value: 'mat-khau-toi' },
    })
    fireEvent.click(screen.getByRole('button', { name: /Mở khoá/ }))

    await waitFor(() => expect(screen.queryByTestId('chat-unlock-gate')).toBeNull())
    expect(screen.queryByTestId('chat-locked-hint')).toBeNull()
  })
})
