import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

import { parseChatMedia } from '../domain/chatMedia'

import { ChatMediaPicker } from './ChatMediaPicker'
vi.mock('emoji-picker-react', () => ({
  default: ({ onEmojiClick }) => (
    <button onClick={() => onEmojiClick({ emoji: String.fromCodePoint(0x1f600) })}>
      Chọn biểu cảm mẫu
    </button>
  ),
}))

describe('chat media picker', () => {
  it('inserts an emoji using the open source picker', async () => {
    const onEmoji = vi.fn()
    render(<ChatMediaPicker onEmoji={onEmoji} onSendMedia={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Biểu cảm, sticker và GIF' }))
    fireEvent.click(await screen.findByText('Chọn biểu cảm mẫu'))
    expect(onEmoji).toHaveBeenCalledWith(String.fromCodePoint(0x1f600))
  })
  it('searches both GIFs and stickers without Vietnamese accents', () => {
    render(<ChatMediaPicker onEmoji={vi.fn()} onSendMedia={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Biểu cảm, sticker và GIF' }))
    fireEvent.click(screen.getByRole('button', { name: 'GIF', exact: true }))
    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm GIF' }), {
      target: { value: 'cam on' },
    })
    expect(screen.getByRole('button', { name: 'GIF Cảm ơn' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'GIF Vui vẻ' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Sticker', exact: true }))
    expect(screen.getByRole('button', { name: 'Sticker Cảm ơn' })).toBeTruthy()
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'khongtimthay' } })
    expect(screen.getByRole('status')).toHaveTextContent('Không tìm thấy')
  })
  it('sends a GIF envelope and keeps the panel open when sending fails', () => {
    const onSend = vi.fn(() => false)
    render(<ChatMediaPicker onEmoji={vi.fn()} onSendMedia={onSend} />)
    fireEvent.click(screen.getByRole('button', { name: 'Biểu cảm, sticker và GIF' }))
    fireEvent.click(screen.getByRole('button', { name: 'GIF', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'GIF Vui vẻ' }))
    expect(parseChatMedia(onSend.mock.calls[0][0]).kind).toBe('gif')
    expect(screen.getByRole('button', { name: 'GIF Vui vẻ' })).toBeTruthy()
  })
})
