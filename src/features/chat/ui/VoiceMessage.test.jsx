import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { VoiceMessage } from './VoiceMessage'
const get = vi.fn()
const decrypt = vi.fn()
vi.mock('@/core/http/httpClient', () => ({ httpClient: { get: (...args) => get(...args) } }))
vi.mock('../domain/voiceMessage', () => ({ decryptVoice: (...args) => decrypt(...args) }))
const voice = { id: 'file-1', key: 'key', iv: 'iv', mime: 'audio/webm', duration: 12 }
beforeEach(() => {
  vi.clearAllMocks()
  get.mockResolvedValue(new Uint8Array([1]))
  decrypt.mockResolvedValue(new Uint8Array([2]))
  URL.createObjectURL = vi.fn(() => 'blob:audio')
  URL.revokeObjectURL = vi.fn()
})
describe('received voice playback', () => {
  it('downloads through authorized HTTP and decrypts before playback', async () => {
    const view = render(<VoiceMessage voice={voice} threadId="t-1" />)
    fireEvent.click(screen.getByText('Nghe bản ghi âm'))
    expect(await screen.findByLabelText('Bản ghi âm tin nhắn')).toHaveAttribute('src', 'blob:audio')
    expect(get).toHaveBeenCalledWith('/chat/threads/t-1/voice/file-1', {
      responseType: 'arraybuffer',
    })
    expect(decrypt).toHaveBeenCalledWith(expect.any(Uint8Array), 'key', 'iv')
    view.unmount()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:audio')
  })
  it('shows a retry when access or decryption fails', async () => {
    get.mockRejectedValueOnce(new Error('403'))
    render(<VoiceMessage voice={voice} threadId="t-1" />)
    fireEvent.click(screen.getByText('Nghe bản ghi âm'))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Không tải được'))
    fireEvent.click(screen.getByText('Nghe bản ghi âm'))
    expect(await screen.findByLabelText('Bản ghi âm tin nhắn')).toBeTruthy()
  })
})
