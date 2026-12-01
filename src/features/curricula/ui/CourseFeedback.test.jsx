import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'

import { CourseFeedback } from './CourseFeedback'

import { apiFetch } from '@/core/http/httpClient'
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { role: 'client' } }),
}))
beforeEach(() => vi.clearAllMocks())
function show() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <CourseFeedback courseId="c1" />
    </QueryClientProvider>,
  )
}
it('only offers the review form to eligible clients and submits feedback', async () => {
  apiFetch.mockImplementation((_url, options) =>
    Promise.resolve(options ? undefined : { reviews: [], eligible: true }),
  )
  show()
  fireEvent.change(await screen.findByLabelText('Cảm nhận của bạn'), {
    target: { value: 'Hướng dẫn rõ ràng' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))
  await waitFor(() =>
    expect(apiFetch).toHaveBeenCalledWith('curricula/c1/feedback', {
      method: 'PUT',
      body: { rating: 5, comment: 'Hướng dẫn rõ ràng' },
    }),
  )
})
it('does not show a form before full completion', async () => {
  apiFetch.mockResolvedValue({ reviews: [], eligible: false })
  show()
  await screen.findByText('Hoàn thành 100% chương trình để đánh giá người phụ trách.')
  expect(screen.queryByRole('button', { name: 'Gửi đánh giá' })).not.toBeInTheDocument()
})
