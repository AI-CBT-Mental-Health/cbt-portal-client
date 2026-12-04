/**
 * @file ChatThread.composer.test — bản ghi âm không bị cắt trong composer.
 *
 * BUG: `VoiceRecorder` ở chế độ `compact` hiển thị panel trạng thái ghi âm /
 * xem trước bằng `absolute bottom-full` BÊN TRONG vùng
 * `chat-input-area` (`overflow-y-auto max-h-[65%]`). Panel tràn ra ngoài khung
 * cuộn → bị danh sách tin nhắn cắt mất, người dùng không thấy nút "Dừng" /
 * "Gửi ghi âm".
 *
 * FIX: panel nằm trong luồng bố cục bình thường (in-flow) → luôn hiện, không
 * bị container cuộn cắt.
 */

import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ChatThread } from './ChatThread'

const apiFetch = vi.fn()
const sendMessage = vi.fn()
const hasVault = vi.fn()
const isVaultUnlocked = vi.fn()
const encryptVoice = vi.fn()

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
  encryptVoice: (...args) => encryptVoice(...args),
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

/** MediaRecorder giả — đủ để chạy qua chuỗi ghi → dừng → xem trước. */
function stubMediaRecorder() {
  class FakeMediaRecorder {
    static isTypeSupported() {
      return true
    }
    constructor() {
      this.state = 'inactive'
      this.mimeType = 'audio/webm'
    }
    start() {
      this.state = 'recording'
    }
    stop() {
      this.state = 'inactive'
      this.ondataavailable({ data: new Blob(['audio']) })
      this.onstop?.()
    }
  }
  vi.stubGlobal('MediaRecorder', FakeMediaRecorder)
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: vi.fn() }] }) },
  })
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
}

beforeEach(() => {
  vi.clearAllMocks()
  historyMessages = []
  hasVault.mockResolvedValue(false)
  isVaultUnlocked.mockReturnValue(false)
  apiFetch.mockResolvedValue({})
  encryptVoice.mockResolvedValue({ content: new Uint8Array([1, 2, 3]), key: 'k', iv: 'iv' })
  stubMediaRecorder()
  if (!Element.prototype.scrollTo) {
    Element.prototype.scrollTo = function scrollTo() {}
  }
})

afterEach(() => vi.unstubAllGlobals())

/**
 * Chờ composer sẵn sàng: strategy E2E resolve bất đồng bộ → nút ghi âm chỉ
 * enable khi strategy là `encrypted` hoặc `plaintext`.
 */
async function waitForMic() {
  const mic = await screen.findByRole('button', { name: 'Ghi âm tin nhắn' })
  await waitFor(() => expect(mic).not.toBeDisabled())
  return mic
}

describe('ChatThread — composer ghi âm không bị cắt', () => {
  it('đặt micro và nút gửi bên trong cùng thanh nhập tin nhắn', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)

    const composer = screen.getByRole('textbox', { name: 'Tin nhắn' }).parentElement
    expect(composer.contains(await waitForMic())).toBe(true)
    expect(composer.contains(screen.getByTestId('chat-send-button'))).toBe(true)
  })

  it('hiện trạng thái ghi âm trong luồng bố cục, không dùng absolute', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    fireEvent.click(await waitForMic())

    const status = await screen.findByRole('status')
    expect(status.className).not.toMatch(/absolute/)
    expect(status.className).not.toMatch(/bottom-full/)
  })

  it('hiện panel xem trước + nút gửi trong luồng bố cục, không dùng absolute', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    fireEvent.click(await waitForMic())
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))

    const preview = await screen.findByLabelText('Nghe lại bản ghi âm')
    const panel = preview.closest('[data-testid="voice-recorder-panel"]')
    expect(panel).toBeTruthy()
    expect(panel.className).not.toMatch(/absolute/)
    expect(panel.className).not.toMatch(/bottom-full/)
    expect(screen.getByRole('button', { name: 'Gửi bản ghi âm' })).toBeTruthy()
  })

  it('phòng eLearning cũng hiện bản ghi âm, không bị cắt', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)

    const mic = await waitForMic()
    expect(mic).not.toBeDisabled()

    fireEvent.click(mic)
    const status = await screen.findByRole('status')
    expect(status.className).not.toMatch(/absolute/)
    expect(status.className).not.toMatch(/bottom-full/)
  })

  it('vùng nhập liệu cuộn được nhưng bản ghi âm vẫn nằm trong luồng', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} />)

    const inputArea = screen.getByTestId('chat-input-area')
    expect(inputArea.className).toMatch(/overflow-y-auto/)

    fireEvent.click(await waitForMic())
    const status = await screen.findByRole('status')
    // Panel nằm trong vùng composer → không bị container cuộn của input cắt.
    expect(inputArea.contains(status)).toBe(true)
  })

  it('gửi bản ghi âm vẫn mã hoá như cũ', async () => {
    render(<ChatThread threadId="t-1" currentUserId="client-1" authToken={null} learningRoom />)

    fireEvent.click(await waitForMic())
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gửi bản ghi âm' }))

    await waitFor(() => expect(sendMessage).toHaveBeenCalled())
    // Body = envelope voice đã mã hoá (id file, mime, duration, key, iv).
    const body = sendMessage.mock.calls[0][0]
    expect(JSON.parse(body)).toEqual({
      id: 'file-1',
      mime: 'audio/webm',
      duration: expect.any(Number),
      key: 'k',
      iv: 'iv',
    })
    expect(encryptVoice).toHaveBeenCalled()
  })
})
