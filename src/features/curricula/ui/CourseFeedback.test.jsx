import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { CourseFeedback } from './CourseFeedback'

import { apiFetch } from '@/core/http/httpClient'
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { role: 'client' } }),
}))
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
  fireEvent.change(await screen.findByLabelText(/Cảm nhận của bạn/), {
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

describe('đánh giá khóa học — báo cáo qua toast SweetAlert2', () => {
  it('gửi đánh giá thành công thì toast success, không còn dòng "Đã lưu đánh giá"', async () => {
    apiFetch.mockImplementation((_url, options) =>
      Promise.resolve(options ? undefined : { reviews: [], eligible: true }),
    )
    show()
    fireEvent.change(await screen.findByLabelText(/Cảm nhận của bạn/), {
      target: { value: 'Hướng dẫn rõ ràng' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/đánh giá/i)
    expect(screen.queryByText('Đã lưu đánh giá.')).toBeNull()
  })

  it('gửi đánh giá lỗi thì toast error với thông điệp lỗi', async () => {
    apiFetch.mockImplementation((_url, options) =>
      options
        ? Promise.reject(new Error('Không thể lưu đánh giá'))
        : Promise.resolve({ reviews: [], eligible: true }),
    )
    show()
    fireEvent.change(await screen.findByLabelText(/Cảm nhận của bạn/), {
      target: { value: 'Hướng dẫn rõ ràng' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi đánh giá' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không thể lưu đánh giá/)
    expect(screen.queryByText('Không thể lưu đánh giá')).toBeNull()
  })

  it('giữ lỗi tải đánh giá trong giao diện vì đây là lỗi truy vấn, không phải lỗi thao tác', async () => {
    apiFetch.mockRejectedValue(new Error('Mất kết nối'))
    show()
    await screen.findByText(/Không tải được đánh giá/)
    expect(notify.error).not.toHaveBeenCalled()
  })
})
