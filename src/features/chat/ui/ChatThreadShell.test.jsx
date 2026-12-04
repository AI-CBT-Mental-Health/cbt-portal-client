/**
 * Regression: KHÔNG được tồn tại layout chat song song.
 *
 * Mọi khung hội thoại phải đi qua `ChatThreadShell` — vỏ dùng chung quy định:
 *   header (cố định) → vùng chat `min-h-0 flex-1` → composer.
 *
 * Nếu ai đó dựng lại vỏ riêng (header + div chiều cao cố định) thì:
 *  - chat không còn chiếm hết chiều cao còn lại,
 *  - composer bị cắt khi viewport thấp,
 *  - phòng phiên lệch khỏi khung chat chuẩn.
 */
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ChatThreadShell } from './ChatThreadShell'

vi.mock('./ChatThread', () => ({
  ChatThread: ({ readOnlyOverride, localSystemMessages }) => (
    <div data-testid="chat-thread-stub" data-readonly={String(!!readOnlyOverride)}>
      {localSystemMessages.length}
    </div>
  ),
}))

describe('ChatThreadShell — vỏ chat dùng chung', () => {
  it('bọc chat trong vùng co giãn theo chiều cao còn lại', () => {
    render(
      <ChatThreadShell threadId="t1" currentUserId="u1" header={<div>Header</div>} />,
    )
    const region = screen.getByTestId('chat-thread-region')
    expect(region.className).toContain('flex-1')
    expect(region.className).toContain('min-h-0')
    expect(region.className).toContain('overflow-hidden')
  })

  it('shell là cột flex cao đầy, không cuộn', () => {
    render(<ChatThreadShell threadId="t1" currentUserId="u1" />)
    const shell = screen.getByTestId('chat-shell')
    expect(shell.className).toContain('flex-col')
    expect(shell.className).toContain('h-full')
    expect(shell.className).toContain('min-h-0')
    expect(shell.className).toContain('overflow-hidden')
  })

  it('render header ở trên vùng chat', () => {
    render(
      <ChatThreadShell
        threadId="t1"
        currentUserId="u1"
        header={<h2 data-testid="head">Hội thoại</h2>}
      />,
    )
    const shell = screen.getByTestId('chat-shell')
    const head = screen.getByTestId('head')
    const region = screen.getByTestId('chat-thread-region')
    expect(head.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(shell.contains(head)).toBe(true)
  })

  it('chuyển tiếp trạng thái chỉ đọc xuống ChatThread', () => {
    render(<ChatThreadShell threadId="t1" currentUserId="u1" readOnly />)
    expect(screen.getByTestId('chat-thread-stub').dataset.readonly).toBe('true')
  })

  it('mặc định ChatThread không chỉ đọc', () => {
    render(<ChatThreadShell threadId="t1" currentUserId="u1" />)
    expect(screen.getByTestId('chat-thread-stub').dataset.readonly).toBe('false')
  })

  it('chuyển tiếp danh sách tin nhắn local (bản ghi âm, cuộc gọi)', () => {
    render(
      <ChatThreadShell
        threadId="t1"
        currentUserId="u1"
        localSystemMessages={[{ id: 'call-1' }]}
      />,
    )
    expect(screen.getByTestId('chat-thread-stub').textContent).toBe('1')
  })

  it('render footer bên dưới vùng chat', () => {
    render(
      <ChatThreadShell
        threadId="t1"
        currentUserId="u1"
        footer={<p data-testid="foot">Lịch sử</p>}
      />,
    )
    const region = screen.getByTestId('chat-thread-region')
    const foot = screen.getByTestId('foot')
    expect(region.compareDocumentPosition(foot) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
