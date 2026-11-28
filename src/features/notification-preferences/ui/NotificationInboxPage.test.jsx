import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, vi, expect } from 'vitest'

import { NotificationInboxPage } from './NotificationInboxPage'
const mutate = vi.fn()
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({}),
  useMutation: () => ({ mutate }),
  useQuery: () => ({
    data: {
      items: [
        {
          id: 'n1',
          eventType: 'session_confirmed',
          createdAt: '2026-11-28T01:00:00Z',
          readAt: null,
        },
        {
          id: 'n2',
          eventType: 'chat_message_new',
          createdAt: '2026-11-28T01:00:00Z',
          readAt: '2026-11-28T02:00:00Z',
        },
      ],
    },
  }),
}))
vi.mock('@/stores/authStore', () => ({ useAuthStore: (fn) => fn({ user: { role: 'client' } }) }))
describe('notification inbox', () => {
  it('uses readable labels and separates settings from inbox', () => {
    render(
      <MemoryRouter>
        <NotificationInboxPage />
      </MemoryRouter>,
    )
    expect(screen.getByText('Lịch hẹn đã được xác nhận')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Giờ nhận và cài đặt' })).toHaveAttribute(
      'href',
      '/client/notification-settings',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Chưa đọc (1)' }))
    expect(screen.queryByText('Bạn có tin nhắn mới')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đánh dấu đã đọc' }))
    expect(mutate).toHaveBeenCalledWith('n1')
  })
})
