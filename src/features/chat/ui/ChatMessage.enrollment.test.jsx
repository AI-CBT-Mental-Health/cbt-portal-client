import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { ChatMessage } from './ChatMessage'

const message = {
  id: 'sys1',
  kind: 'system',
  subKind: 'curriculum',
  body: 'Chương trình CBT',
  linkTarget: '/therapist/clients/client1/courses/cur1',
  createdAt: '2026-11-27T03:00:00Z',
}

describe('Bản ghi cuộc gọi trong chat', () => {
  it('hiển thị bản ghi dưới dạng tin nhắn âm thanh', () => {
    render(
      <ChatMessage
        message={{
          id: 'call-recording-r1',
          threadId: 'thread-1',
          createdAt: '2026-12-04T04:00:55Z',
          recording: { id: 'r1', sessionId: 's1', durationSeconds: 24, mime: 'audio/webm' },
        }}
      />,
    )
    const recording = screen.getByText('Bản ghi cuộc gọi').closest('article')
    expect(recording).toBeInTheDocument()
    expect(recording).not.toHaveClass('bg-white', 'border', 'p-3')
    expect(screen.getByRole('button', { name: 'Phát bản ghi âm' })).toBeInTheDocument()
    expect(screen.getByText('0:00 / 0:24')).toBeInTheDocument()
  })
})

describe('Thẻ chương trình trong chat', () => {
  it('mở chi tiết chương trình cho client và không xác nhận tham gia trong chat', () => {
    render(
      <MemoryRouter>
        <ChatMessage message={message} viewerRole="client" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link').getAttribute('href')).toBe('/client/sessions/courses/cur1')
    expect(screen.queryByRole('button', { name: /tham gia/i })).toBeNull()
  })
  it('mở đúng chương trình khách hàng cho therapist', () => {
    render(
      <MemoryRouter>
        <ChatMessage message={message} viewerRole="therapist" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link').getAttribute('href')).toBe(message.linkTarget)
  })
})
