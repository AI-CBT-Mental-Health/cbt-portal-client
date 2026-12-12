import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { SubmissionInbox } from './SubmissionInbox'

// Radix dùng scrollIntoView cho item được focus — jsdom không có.
beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

vi.mock('@/features/treatment/data/useSubmissions', () => ({
  useSubmissions: () => ({
    submissions: [
      {
        id: 'one',
        clientId: 'client',
        client: 'Khách',
        title: 'Bài buổi một',
        sessionNumber: 1,
        status: 'pending',
      },
      {
        id: 'two',
        clientId: 'client',
        client: 'Khách',
        title: 'Bài buổi hai',
        sessionNumber: 2,
        status: 'pending',
      },
    ],
  }),
  useGradeSubmission: () => ({ mutate: vi.fn() }),
  useRequestResubmission: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('./VersionedSubmissionReview', () => ({
  VersionedSubmissionReview: ({ exerciseId, legacy }) => (
    <div>
      Chi tiết bài làm {exerciseId}
      {legacy}
    </div>
  ),
}))

function show(props = {}) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <SubmissionInbox {...props} />
    </QueryClientProvider>,
  )
}

describe('SubmissionInbox lesson scope', () => {
  it('only shows assigned lesson exercises and hides the lesson selector', () => {
    show({ clientId: 'client', exerciseIds: ['one'] })
    expect(screen.getByText('Bài buổi một')).toBeVisible()
    expect(screen.queryByText('Bài buổi hai')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('shows no exercises when the current lesson has none', () => {
    show({ clientId: 'client', exerciseIds: [] })
    expect(screen.getByText('Không có bài cần chấm')).toBeVisible()
    expect(screen.queryByText('Bài buổi một')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('keeps the lesson selector in the general grading inbox', () => {
    show()
    expect(screen.getByRole('combobox')).toBeVisible()
    expect(screen.getByRole('combobox', { name: 'Lọc theo buổi' })).toHaveTextContent('Tất cả buổi')
  })
})

describe('SubmissionInbox layout', () => {
  it('dùng Tabs dùng chung (tablist) thay vì tab bar tuỳ biến', () => {
    show({ clientId: 'client' })
    expect(screen.getByRole('tablist')).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Cần chấm · 2' })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Đã chấm · 0' })).toBeVisible()
    expect(screen.getByRole('tab', { name: 'Tất cả · 2' })).toBeVisible()
  })

  it('danh sách chỉ cuộn ở vùng trang, không lồng khung cuộn cố định', () => {
    show({ clientId: 'client' })
    const list = screen.getByRole('list', { name: 'Danh sách bài nộp' })
    expect(list).toBeVisible()
    expect(list.querySelector('[role="region"]')).toBeNull()
    expect(screen.queryByTestId('scroll-view')).toBeNull()
  })

  it('không dùng breakpoint 2xl cứng cho bố cục', () => {
    const { container } = show({ clientId: 'client' })
    expect(container.querySelector('[class*="2xl:"]')).toBeNull()
  })

  it('đánh dấu required bằng sao đỏ aria-hidden và aria-required', () => {
    show({ clientId: 'client' })
    const score = screen.getByLabelText(/Điểm \(0-100\)/, { selector: 'input' })
    expect(score).toHaveAttribute('aria-required', 'true')
    expect(score).not.toHaveAttribute('required')
    const star = screen.getByText('*', { selector: '[aria-hidden="true"]' })
    expect(star).toHaveClass('text-rose-600')
    const feedback = screen.getByLabelText('Nhận xét cho thân chủ')
    expect(feedback).not.toHaveAttribute('aria-required')
  })

  it('giữ đúng bài đang chọn khi danh sách đổi thứ tự', () => {
    const { rerender } = show({ clientId: 'client', exerciseIds: ['one', 'two'] })
    fireEvent.click(screen.getByRole('button', { name: /Bài buổi hai/ }))
    expect(screen.getByText('Chi tiết bài làm two')).toBeVisible()
    rerender(
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <SubmissionInbox clientId="client" exerciseIds={['two', 'one']} />
      </QueryClientProvider>,
    )
    expect(screen.getByText('Chi tiết bài làm two')).toBeVisible()
    expect(screen.getByRole('button', { name: /Bài buổi hai/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
  })

  it('hiển thị trạng thái rỗng rõ ràng', () => {
    show({ clientId: 'client', exerciseIds: [] })
    expect(screen.getByText('Không có bài cần chấm')).toBeVisible()
    expect(screen.queryByText('Chọn bài nộp để xem chi tiết')).not.toBeInTheDocument()
  })

  it('giữ nội dung đang nhập khi đổi tab', () => {
    show({ clientId: 'client' })
    fireEvent.change(screen.getByLabelText('Nhận xét cho thân chủ'), {
      target: { value: 'Nhận xét dở dang' },
    })
    fireEvent.click(screen.getByRole('tab', { name: 'Đã chấm · 0' }))
    expect(screen.getByLabelText('Nhận xét cho thân chủ')).toHaveValue('Nhận xét dở dang')
    fireEvent.click(screen.getByRole('tab', { name: 'Cần chấm · 2' }))
    expect(screen.getByLabelText('Nhận xét cho thân chủ')).toHaveValue('Nhận xét dở dang')
  })
})
