import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, expect, it, vi, beforeEach } from 'vitest'

import { ChatThread } from './ChatThread'

if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = function scrollTo() {}
}

vi.mock('@/core/http/httpClient', () => ({
  apiFetch: vi.fn(),
  httpClient: { post: vi.fn().mockResolvedValue({ id: 'file-1' }) },
}))
vi.mock('@/features/chat/domain/keyVault', () => ({
  hasVault: vi.fn().mockResolvedValue(false),
  isVaultUnlocked: vi.fn(),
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
  encodeVoiceMessage: (p) => JSON.stringify(p),
}))
vi.mock('../data/useChatSocket.js', () => ({
  useChatThread: () => ({
    data: { id: 't-1', clientId: 'c1', counselorId: 'k1', kind: 'care', clientAlias: 'A', counselorName: 'Cô L' },
  }),
  useChatHistory: () => ({ data: { messages: [] }, isLoading: false }),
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
vi.mock('../data/useSystemEvents.js', () => ({ useSystemEvents: () => ({ data: [] }) }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (sel) => sel({ user: { id: 'c1', role: 'client' } }),
}))

beforeEach(() => {
  vi.stubGlobal('MediaRecorder', class {
    static isTypeSupported() { return true }
    constructor() { this.state = 'inactive'; this.mimeType = 'audio/webm' }
    start() { this.state = 'recording' }
    stop() { this.state = 'inactive'; this.ondataavailable({ data: new Blob(['a']) }); this.onstop?.() }
  })
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
  })
  URL.createObjectURL = vi.fn(() => 'blob:x')
  URL.revokeObjectURL = vi.fn()
})

describe('grid placement reasoning', () => {
  it('records which elements carry explicit grid placement', async () => {
    render(<ChatThread threadId="t-1" currentUserId="c1" authToken={null} learningRoom />)
    const mic = await screen.findByRole('button', { name: 'Ghi âm tin nhắn' })
    await waitFor(() => expect(mic).not.toBeDisabled())

    const read = (el, label) => {
      const c = typeof el.className === 'string' ? el.className : ''
      console.log(label, '=> col-start?', /col-start-/.test(c), '| row-start?', /row-start-/.test(c), '| col-span?', /col-span-/.test(c))
      console.log('   ', c.slice(0, 200))
    }

    console.log('--- IDLE ---')
    read(mic, 'mic button')
    read(screen.getByTestId('chat-send-button'), 'send button')

    fireEvent.click(mic)
    const status = await screen.findByRole('status')
    console.log('--- RECORDING ---')
    read(status, 'status panel')
    read(screen.getByTestId('chat-send-button'), 'send button')

    fireEvent.click(screen.getByRole('button', { name: 'Dừng ghi âm' }))
    const preview = await screen.findByLabelText('Nghe lại bản ghi âm')
    const panel = preview.closest('[data-testid="voice-recorder-panel"]')
    console.log('--- PREVIEW ---')
    read(panel, 'preview panel')
    read(screen.getByTestId('chat-send-button'), 'send button')

    console.log('--- PREVIEW parent chain ---')
    let n = panel.parentElement
    let i = 0
    while (n && i < 4) {
      const c = typeof n.className === 'string' ? n.className : ''
      console.log('  [' + i + '] <' + n.tagName.toLowerCase() + '> ' + c.slice(0, 150))
      n = n.parentElement
      i++
    }
    expect(true).toBe(true)
  })
})
