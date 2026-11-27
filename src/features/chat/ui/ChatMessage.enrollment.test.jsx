import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatMessage } from './ChatMessage'
import { apiFetch } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'client1' } }),
}))
const message = {
  id: 'sys1',
  kind: 'system',
  subKind: 'curriculum',
  body: 'Lời mời CBT',
  linkTarget: '/client/sessions?invitation=en1',
  createdAt: '2026-11-27T03:00:00Z',
}
function open(role = 'client') {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <ChatMessage message={message} viewerRole={role} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
describe('Xác nhận chương trình ngay trong chat', () => {
  beforeEach(() => {
    vi.mocked(apiFetch).mockReset()
  })
  it('chỉ gọi xác nhận sau khi khách hàng tự bấm nút', async () => {
    let status = 'pending'
    vi.mocked(apiFetch).mockImplementation(async (path) => {
      if (path.endsWith('/accept')) {
        status = 'active'
        return { id: 'en1', status }
      }
      return { enrollments: [{ id: 'en1', status }] }
    })
    open()
    const button = await screen.findByRole('button', { name: 'Xác nhận tham gia' })
    expect(apiFetch).not.toHaveBeenCalledWith(expect.stringContaining('/accept'), expect.anything())
    fireEvent.click(button)
    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith('/curricula/enrollments/en1/accept', {
        method: 'POST',
      }),
    )
    expect(await screen.findByText('Bạn đã xác nhận tham gia')).toBeInTheDocument()
  })
  it('therapist không thấy nút xác nhận thay khách hàng', () => {
    open('therapist')
    expect(screen.queryByRole('button', { name: 'Xác nhận tham gia' })).not.toBeInTheDocument()
    expect(apiFetch).not.toHaveBeenCalled()
  })
})
