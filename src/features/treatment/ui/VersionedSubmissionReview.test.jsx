import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { VersionedSubmissionReview } from './VersionedSubmissionReview'

import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'

// Radix dùng scrollIntoView cho item được focus — jsdom không có.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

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

function show(props = {}) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <VersionedSubmissionReview exerciseId="e1" {...props} />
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

  it('hiện lại bảng worksheet thân chủ đã điền, không chỉ HTML rỗng', async () => {
    apiFetch.mockResolvedValue({
      ...work,
      assignment: {
        title: 'Đánh giá tâm trạng',
        worksheetSnapshot: {
          handoutId: 'rating-moods',
          title: 'Đánh giá tâm trạng (Rating Moods)',
          fields: [
            { id: 'event1', label: '1. Sự kiện', type: 'textarea', required: true },
            { id: 'mood1', label: 'Tâm trạng sự kiện 1 (0–100)', type: 'number', required: true },
          ],
          layout: {
            type: 'table',
            tables: [
              {
                id: 'rating-events',
                title: 'Đánh giá tâm trạng (tr.158)',
                columns: [
                  { id: 'rating-events-col-1', label: 'Sự kiện' },
                  { id: 'rating-events-col-2', label: 'Tâm trạng (0–100)' },
                ],
                rows: [
                  {
                    id: 'rating-events-row-1',
                    label: '',
                    cells: ['event1', 'mood1'],
                  },
                ],
              },
            ],
          },
        },
      },
      versions: [
        {
          id: 'v1',
          version: 1,
          submittedAt: '2026-12-01T09:00:00Z',
          answer: {
            worksheetRows: [
              { fieldId: 'event1', value: 'Bị bạn thân phớt lờ' },
              { fieldId: 'mood1', value: '70' },
            ],
            attachments: [],
          },
          review: null,
        },
      ],
    })
    show()
    // Câu trả lời hiện trong đúng ô của bảng, không đổ thành danh sách nhãn.
    expect(await screen.findByText('Bị bạn thân phớt lờ')).toBeInTheDocument()
    // Số trang in của sách không hiện ra — snapshot cũ trong DB vẫn có thể còn.
    expect(screen.getByRole('table', { name: /Đánh giá tâm trạng/ })).toBeInTheDocument()
    expect(screen.queryByText(/tr\.158/)).toBeNull()
    expect(screen.getByRole('columnheader', { name: 'Sự kiện' })).toBeInTheDocument()
  })
})

describe('VersionedSubmissionReview layout', () => {
  it('dùng Select dùng chung cho chọn lần nộp với nhãn liên kết', async () => {
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    expect(screen.getByRole('combobox', { name: 'Lần nộp' })).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Lần nộp' })).toHaveTextContent('Lần 1')
    expect(document.querySelector('select')).toBeNull()
  })

  it('không dùng breakpoint 2xl cứng', async () => {
    const { container } = show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    expect(container.querySelector('[class*="2xl:"]')).toBeNull()
  })

  it('hiển thị trạng thái loading và error rõ ràng bằng Alert', async () => {
    let resolveWork
    apiFetch.mockReturnValue(new Promise((resolve) => (resolveWork = resolve)))
    show()
    expect(screen.getByRole('status')).toHaveTextContent(/Đang tải phiên bản bài làm/)
    resolveWork(work)
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
  })
})

describe('VersionedSubmissionReview hành vi theo phiên bản', () => {
  const multiVersionWork = {
    ...work,
    versions: [
      {
        id: 'v2',
        version: 2,
        submittedAt: '2026-12-03T09:00:00Z',
        answer: { html: '<p>Bản hai</p>', attachments: [] },
        review: null,
      },
      {
        id: 'v1',
        version: 1,
        submittedAt: '2026-12-01T09:00:00Z',
        answer: { html: '<p>Bản một</p>', attachments: [] },
        review: { action: 'publish', score: 40, feedback: 'Đã chấm' },
      },
    ],
  }

  it('mặc định mở phiên bản mới nhất và chỉ phiên bản mới nhất được sửa', async () => {
    apiFetch.mockResolvedValue(multiVersionWork)
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    expect(screen.getByText('Bản hai')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Công bố kết quả' })).toBeEnabled()
    fireEvent.click(screen.getByRole('combobox', { name: 'Lần nộp' }))
    fireEvent.click(await screen.findByRole('option', { name: /Lần 1 ·/ }))
    expect(await screen.findByText('Bản một')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Công bố kết quả' })).toBeNull()
    expect(screen.getByText(/Đã công bố/)).toBeInTheDocument()
  })

  it('đổi phiên bản thì reset điểm và nhận xét theo review của phiên bản đó', async () => {
    apiFetch.mockResolvedValue(multiVersionWork)
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    fireEvent.change(screen.getByLabelText('Nhận xét chung'), {
      target: { value: 'Đang soạn cho bản hai' },
    })
    fireEvent.click(screen.getByRole('combobox', { name: 'Lần nộp' }))
    fireEvent.click(await screen.findByRole('option', { name: /Lần 1 ·/ }))
    await screen.findByText('Bản một')
    expect(screen.getByLabelText('Nhận xét chung')).toHaveValue('Đã chấm')
  })
})

describe('yêu cầu thân chủ nộp lại bài', () => {
  it('chặn gửi khi chưa nêu lý do và chỉ rõ lý do cần ghi ở đâu', async () => {
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    const button = screen.getByRole('button', { name: 'Yêu cầu nộp lại' })
    expect(button).toBeDisabled()
    expect(screen.getByText(/Nêu rõ lý do cần nộp lại/)).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nhận xét chung'), {
      target: { value: 'Bài lạc đề, cần làm lại.' },
    })
    expect(button).toBeEnabled()
    expect(screen.queryByText(/Nêu rõ lý do cần nộp lại/)).toBeNull()
  })

  it('gửi action revision kèm lý do và báo đã gửi yêu cầu', async () => {
    const calls = []
    apiFetch.mockImplementation((url, options) => {
      if (!options) return Promise.resolve(work)
      calls.push({ url, options })
      return Promise.resolve({ ok: true })
    })
    show()
    await screen.findByText('Bài thực hành · xem và chấm theo phiên bản')
    fireEvent.change(screen.getByLabelText('Nhận xét chung'), {
      target: { value: 'Bài lạc đề, cần làm lại.' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Yêu cầu nộp lại' }))

    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toBe('Đã gửi yêu cầu nộp lại bài.')
    expect(calls).toHaveLength(1)
    expect(calls[0].url).toBe('/exercises/e1/work/review')
    expect(calls[0].options).toMatchObject({
      method: 'POST',
      body: expect.objectContaining({ action: 'revision', feedback: 'Bài lạc đề, cần làm lại.' }),
    })
    expect(notify.error).not.toHaveBeenCalled()
  })

  it('hiển thị phiên bản đã bị trả là "chờ thân chủ gửi bài mới"', async () => {
    apiFetch.mockResolvedValue({
      ...work,
      versions: [
        {
          ...work.versions[0],
          review: { action: 'revision', score: 0, feedback: 'Bài lạc đề, cần làm lại.' },
        },
      ],
    })
    show()
    expect(
      await screen.findByText('Đã yêu cầu nộp lại · chờ thân chủ gửi bài mới.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Yêu cầu nộp lại' })).toBeNull()
  })
})
