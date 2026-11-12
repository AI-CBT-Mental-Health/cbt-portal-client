/**
 * @file ChatThread.senderLabel.test — nhãn tên người gửi không được lệch.
 *
 * Regression cho bug hiển thị xen kẽ "Cô Linh · TVV" và "BN · TVV" giữa các
 * dòng tin nhắn.
 *
 * NGUYÊN NHÂN: `ChatThread` truyền `otherAlias={showAlias ? senderName : undefined}`.
 * Với tin sau trong nhóm liên tiếp, `showAlias = false` → `undefined` → rơi vào
 * default `'BN'` của `ChatMessage`. Nhưng nhãn "· TVV" render độc lập với
 * `showAlias` (chỉ phụ thuộc `senderRole`), nên vẫn hiện → "BN · TVV".
 *
 * FIX: luôn truyền tên thật; tách quyết định ẩn/hiện nhãn sang `showSenderLabel`.
 */

import { render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatThread } from './ChatThread'

const apiFetch = vi.fn()
const hasVault = vi.fn()
const isVaultUnlocked = vi.fn()

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: (...args) => apiFetch(...args),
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

/** Thread chăm sóc: client-1 ↔ counselor-1, biệt danh TVV = "Cô Linh". */
const THREAD = {
  id: 't-1',
  clientId: 'client-1',
  counselorId: 'counselor-1',
  kind: 'care',
  clientAlias: 'AAA',
  counselorName: 'Cô Linh',
}

let historyMessages = []

vi.mock('../data/useChatSocket.js', () => ({
  useChatThread: () => ({ data: THREAD }),
  useChatHistory: () => ({ data: { messages: historyMessages }, isLoading: false }),
  useMarkThreadRead: () => ({ mutate: vi.fn() }),
  useChatSocket: () => ({
    connected: true,
    liveMessages: [],
    sendMessage: vi.fn(),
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

/** Tin plaintext từ TVV (senderRole = 'counselor'). */
const fromCounselor = (id, body) => ({
  id,
  threadId: 't-1',
  senderId: 'counselor-1',
  senderRole: 'counselor',
  body,
  ciphertext: null,
  nonce: null,
  createdAt: new Date().toISOString(),
})

beforeEach(() => {
  vi.clearAllMocks()
  historyMessages = []
  hasVault.mockResolvedValue(false)
  isVaultUnlocked.mockReturnValue(false)
  apiFetch.mockResolvedValue({})
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = function scrollTo() {}
  }
})

describe('ChatThread — nhãn tên người gửi', () => {
  it('tin đầu nhóm hiện tên TVV kèm nhãn "· TVV"', async () => {
    historyMessages = [fromCounselor('m-1', 'Xin chào')]

    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    await waitFor(() => expect(screen.getByText('Xin chào')).toBeTruthy())
    expect(screen.getByText(/Cô Linh/)).toBeTruthy()
    expect(screen.getByText(/· TVV/)).toBeTruthy()
  })

  it('tin sau trong nhóm liên tiếp KHÔNG hiện nhãn tên sai (không "BN · TVV")', async () => {
    historyMessages = [fromCounselor('m-1', 'Tin một'), fromCounselor('m-2', 'Tin hai')]

    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    await waitFor(() => expect(screen.getByText('Tin hai')).toBeTruthy())

    // Không được có bất kỳ dòng nào hiện "BN" làm tên người gửi.
    expect(screen.queryByText(/^BN/)).toBeNull()
    // Nhãn "· TVV" chỉ xuất hiện 1 lần (ở tin đầu nhóm).
    expect(screen.getAllByText(/· TVV/)).toHaveLength(1)
  })

  it('nhiều tin liên tiếp: tên hiện đúng 1 lần, không lặp lại mỗi dòng', async () => {
    historyMessages = [
      fromCounselor('m-1', 'Một'),
      fromCounselor('m-2', 'Hai'),
      fromCounselor('m-3', 'Ba'),
    ]

    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    await waitFor(() => expect(screen.getByText('Ba')).toBeTruthy())
    expect(screen.getAllByText(/Cô Linh/)).toHaveLength(1)
    expect(screen.getAllByText(/· TVV/)).toHaveLength(1)
  })

  it('tin của bệnh nhân (client) không hiện nhãn "· TVV"', async () => {
    historyMessages = [
      {
        id: 'c-1',
        threadId: 't-1',
        senderId: 'client-1',
        senderRole: 'client',
        body: 'Tôi cần hỗ trợ',
        ciphertext: null,
        nonce: null,
        createdAt: new Date().toISOString(),
      },
    ]

    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    await waitFor(() => expect(screen.getByText('Tôi cần hỗ trợ')).toBeTruthy())
    expect(screen.queryByText(/· TVV/)).toBeNull()
  })
})
