import { fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { VoiceRecorder } from './VoiceRecorder'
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
    expect(await screen.findByRole('alert')).toHaveTextContent('micro')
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
