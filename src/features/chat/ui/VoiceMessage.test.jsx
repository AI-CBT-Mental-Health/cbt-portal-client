import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { VoiceMessage } from './VoiceMessage'
const get = vi.fn()
const decrypt = vi.fn()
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
vi.mock('@/core/http/httpClient', () => ({ httpClient: { get: (...args) => get(...args) } }))
vi.mock('../domain/voiceMessage', () => ({ decryptVoice: (...args) => decrypt(...args) }))
const voice = { id: 'file-1', key: 'key', iv: 'iv', mime: 'audio/webm', duration: 12 }
beforeEach(() => {
  vi.clearAllMocks()
  get.mockResolvedValue(new Uint8Array([1]))
  decrypt.mockResolvedValue(new Uint8Array([2]))
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  URL.createObjectURL = vi.fn(() => 'blob:audio')
  URL.revokeObjectURL = vi.fn()
})
describe('received voice playback', () => {
  it('plays a session call recording through its authorized endpoint without voice decryption', async () => {
    render(
      <VoiceMessage
        voice={{ id: 'recording-1', sessionId: 'session-1', duration: 24, mime: 'audio/webm' }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Phát bản ghi âm' }))
    await waitFor(() =>
      expect(screen.getByLabelText('Bản ghi âm tin nhắn')).toHaveAttribute('src', 'blob:audio'),
    )
    expect(get).toHaveBeenCalledWith('/sessions/session-1/recordings/recording-1', {
      responseType: 'arraybuffer',
    })
    expect(decrypt).not.toHaveBeenCalled()
    expect(screen.getByText('0:00 / 0:24')).toBeTruthy()
  })
  it('downloads through authorized HTTP and decrypts before playback', async () => {
    const view = render(<VoiceMessage voice={voice} threadId="t-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Phát bản ghi âm' }))
    await waitFor(() =>
      expect(screen.getByLabelText('Bản ghi âm tin nhắn')).toHaveAttribute('src', 'blob:audio'),
    )
    expect(get).toHaveBeenCalledWith('/chat/threads/t-1/voice/file-1', {
      responseType: 'arraybuffer',
    })
    expect(decrypt).toHaveBeenCalledWith(expect.any(Uint8Array), 'key', 'iv')
    view.unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:audio')
  })
  it('updates playback position and pauses without downloading again', async () => {
    render(<VoiceMessage voice={voice} threadId="t-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Phát bản ghi âm' }))
    await waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled())
    const audio = screen.getByLabelText('Bản ghi âm tin nhắn')
    fireEvent.play(audio)
    expect(screen.getByRole('button', { name: 'Tạm dừng bản ghi âm' })).toBeTruthy()
    audio.currentTime = 5
    fireEvent.timeUpdate(audio)
    expect(screen.getByText('0:05 / 0:12')).toBeTruthy()
    fireEvent.change(screen.getByRole('slider'), { target: { value: '8' } })
    expect(audio.currentTime).toBe(8)
    fireEvent.ended(audio)
    expect(screen.getByRole('button', { name: 'Phát bản ghi âm' })).toBeTruthy()
    expect(get).toHaveBeenCalledTimes(1)
  })
  it('báo lỗi tải/phát qua toast và vẫn cho thử lại', async () => {
    get.mockRejectedValueOnce(new Error('403'))
    render(<VoiceMessage voice={voice} threadId="t-1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Phát bản ghi âm' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không tải hoặc phát được/)
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Phát bản ghi âm' }))
    await waitFor(() =>
      expect(screen.getByLabelText('Bản ghi âm tin nhắn')).toHaveAttribute('src', 'blob:audio'),
    )
  })
})
