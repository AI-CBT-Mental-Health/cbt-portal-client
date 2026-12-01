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
