import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { VersionedSubmissionReview } from './VersionedSubmissionReview'

import { apiFetch } from '@/core/http/httpClient'

vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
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
vi.mock('@/features/curricula/ui/SubmissionFiles', () => ({
  PrivateFileViewer: () => <p>Xem tệp</p>,
}))

const work = {
  versions: [
    {
      id: 'v1',
      version: 1,
      submittedAt: '2026-12-01T09:00:00Z',
      answer: { html: '<p>Nội dung bài làm</p>', attachments: [] },
      review: null,
    },
  ],
  rubric: [{ id: 'r1', label: 'Nội dung', maxScore: 50 }],
  files: [],
}

function show() {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <VersionedSubmissionReview exerciseId="e1" />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  apiFetch.mockResolvedValue(work)
})

describe('chấm bài theo phiên bản — báo cáo qua toast SweetAlert2', () => {
  it('lưu nháp thành công thì toast success, không còn dòng "Đã lưu kết quả"', async () => {
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp' }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/kết quả/i)
    expect(screen.queryByText('Đã lưu kết quả.')).toBeNull()
  })

  it('lưu kết quả lỗi thì toast error, không còn khối báo lỗi tự dựng', async () => {
    apiFetch.mockImplementation((_url, options) =>
      options ? Promise.reject(new Error('Không thể lưu kết quả')) : Promise.resolve(work),
    )
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    fireEvent.click(screen.getByRole('button', { name: 'Lưu nháp' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không thể lưu kết quả/)
    expect(screen.queryByText('Không thể lưu kết quả')).toBeNull()
  })

  it('giữ lỗi tải bài làm trong giao diện vì đây là lỗi truy vấn, không phải lỗi thao tác', async () => {
    apiFetch.mockRejectedValue(new Error('Mất kết nối'))
    show()
    await screen.findByText(/Không tải được bài làm/)
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('giữ nội dung bài làm và tiêu chí chấm điểm trong giao diện', async () => {
    show()
    expect(await screen.findByText('Nội dung bài làm')).toBeInTheDocument()
    expect(screen.getByLabelText('Nội dung / 50')).toBeInTheDocument()
    expect(screen.getByText(/không thể hiện mức hồi phục lâm sàng/i)).toBeInTheDocument()
  })
})
