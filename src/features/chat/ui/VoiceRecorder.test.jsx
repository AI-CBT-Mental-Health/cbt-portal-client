import { fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { VoiceRecorder } from './VoiceRecorder'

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

let recorder
const stop = vi.fn()
beforeEach(() => {
  vi.stubGlobal(
    'MediaRecorder',
    class {
      static isTypeSupported() {
        return true
      }
      constructor() {
        recorder = this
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
    },
  )
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop }] }) },
  })
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => vi.unstubAllGlobals())
describe('voice recording controls', () => {
  it('records, previews and sends only after explicit confirmation', async () => {
    const send = vi.fn().mockResolvedValue(true)
    render(<VoiceRecorder onSend={send} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))
    await screen.findByRole('button', { name: 'Dừng ghi âm' })
    fireEvent.click(screen.getByRole('button', { name: 'Dừng ghi âm' }))
    expect(await screen.findByLabelText('Nghe lại bản ghi âm')).toBeTruthy()
    expect(send).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Gửi bản ghi âm' }))
    await waitFor(() => expect(send).toHaveBeenCalledWith(expect.any(Blob), expect.any(Number)))
    expect(stop).toHaveBeenCalled()
  })
  it('handles denied microphone permission', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(new Error('denied'))
    render(<VoiceRecorder onSend={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/micro/)
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('báo lỗi gửi bản ghi âm qua toast và giữ lại bản ghi để thử lại', async () => {
    const send = vi.fn().mockRejectedValue(new Error('Mạng chập chờn'))
    render(<VoiceRecorder onSend={send} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))
    await screen.findByRole('button', { name: 'Dừng ghi âm' })
    fireEvent.click(screen.getByRole('button', { name: 'Dừng ghi âm' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Gửi bản ghi âm' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Mạng chập chờn/)
    // Vẫn giữ bản ghi để người dùng thử gửi lại.
    expect(screen.getByLabelText('Nghe lại bản ghi âm')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('releases the microphone when leaving the conversation', async () => {
    const view = render(<VoiceRecorder onSend={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))
    await screen.findByRole('button', { name: 'Dừng ghi âm' })
    act(() => view.unmount())
    expect(recorder.state).toBe('inactive')
    expect(stop).toHaveBeenCalled()
  })
})

/**
 * Compact mode is used inside the chat composer, whose scroll container
 * (`chat-input-area`, `overflow-y-auto`) used to clip the absolutely
 * positioned status/preview panel (`absolute bottom-full`).
 *
 * The panel must therefore live in the NORMAL layout flow so it always takes
 * space and is never clipped by the message list or the scroll container.
 */
describe('voice recorder compact layout (no clipping)', () => {
  it('renders the recording status in normal flow, not absolutely positioned', async () => {
    render(<VoiceRecorder compact onSend={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))

    const status = await screen.findByRole('status')
    expect(status.className).not.toMatch(/absolute/)
    expect(status.className).not.toMatch(/bottom-full/)
  })

  it('renders the preview controls in normal flow, not absolutely positioned', async () => {
    render(<VoiceRecorder compact onSend={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Dừng ghi âm' }))

    const preview = await screen.findByLabelText('Nghe lại bản ghi âm')
    const panel = preview.closest('[data-testid="voice-recorder-panel"]')
    expect(panel).toBeTruthy()
    expect(panel.className).not.toMatch(/absolute/)
    expect(panel.className).not.toMatch(/bottom-full/)
  })

  it('báo lỗi micro qua toast mà không dựng khối lỗi trong composer', async () => {
    navigator.mediaDevices.getUserMedia.mockRejectedValueOnce(new Error('denied'))
    render(<VoiceRecorder compact onSend={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ghi âm tin nhắn' }))

    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
