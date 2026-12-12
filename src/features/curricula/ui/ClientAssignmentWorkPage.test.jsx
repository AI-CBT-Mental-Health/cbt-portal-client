import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientAssignmentWorkPage } from './ClientAssignmentWorkPage'

const learning = vi.hoisted(() => ({ current: { data: { assignments: [] }, isLoading: false } }))
vi.mock('../data/useLearning', () => ({ useLearning: () => learning.current }))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 'client-1', role: 'client' } }),
}))

const request = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: request }))

vi.mock('./LessonWorksheet', () => ({
  LessonWorksheet: ({ exercise }) => <p>Worksheet {exercise.title}</p>,
}))

function open(path) {
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route
            path="/client/assignments/:exerciseId/work"
            element={<ClientAssignmentWorkPage />}
          />
          <Route
            path="/client/sessions/courses/:courseId/workspace"
            element={<p>Không gian buổi trị liệu</p>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('ClientAssignmentWorkPage', () => {
  beforeEach(() => {
    request.mockReset()
    learning.current = { data: { assignments: [] }, isLoading: false }
  })

  it('dựng trang làm bài từ danh sách bài được giao, có link quay lại buổi', async () => {
    learning.current = {
      isLoading: false,
      data: {
        assignments: [
          {
            id: 'e1',
            title: 'Đánh giá tâm trạng',
            status: 'assigned',
            dueDate: '2026-12-20',
            createdAt: '2026-12-10T09:00:00.000Z',
          },
        ],
      },
    }
    open('/client/assignments/e1/work?courseId=c1&sessionNumber=3')

    expect(screen.getByRole('heading', { name: 'Đánh giá tâm trạng' })).toBeInTheDocument()
    expect(screen.getByText('Chờ làm')).toBeInTheDocument()
    expect(screen.getByText(/Hạn nộp: 20\/12\/2026/)).toBeInTheDocument()
    expect(screen.getByText('Worksheet Đánh giá tâm trạng')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Quay lại buổi trị liệu/ })).toHaveAttribute(
      'href',
      '/client/sessions/courses/c1/workspace?sessionNumber=3&tab=assignments',
    )
  })

  it('đọc bài từ endpoint bài nộp khi bài không nằm trong danh sách buổi', async () => {
    request.mockResolvedValue({
      assignment: {
        id: 'e2',
        title: 'Đánh giá chức năng ABC',
        status: 'submitted',
        dueDate: null,
        createdAt: '2026-12-09T09:00:00.000Z',
        worksheetSnapshot: null,
      },
    })
    open('/client/assignments/e2/work')

    expect(
      await screen.findByRole('heading', { name: 'Đánh giá chức năng ABC' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Đã nộp')).toBeInTheDocument()
    expect(screen.getByText('Không giới hạn hạn nộp')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Quay lại danh sách bài tập/ })).toHaveAttribute(
      'href',
      '/client/exercises',
    )
  })

  it('quay lại đúng vị trí xuất phát (tab + ngày + bộ lọc) khi mở từ link có `from`', async () => {
    learning.current = {
      isLoading: false,
      data: {
        assignments: [
          {
            id: 'e3',
            title: 'Nhật ký cảm xúc',
            status: 'assigned',
            dueDate: '2026-12-20',
            createdAt: '2026-12-10T09:00:00.000Z',
          },
        ],
      },
    }
    const from = '/client/exercises?tab=calendar&cview=week&date=2026-12-10'
    open(`/client/assignments/e3/work?from=${encodeURIComponent(from)}`)

    // Nhãn nói đúng nơi sẽ tới: quay về lịch, không phải danh sách.
    expect(screen.getByRole('link', { name: /Quay lại lịch bài tập/ })).toHaveAttribute(
      'href',
      from,
    )
  })

  it('bỏ qua `from` không phải đường dẫn nội bộ', () => {
    learning.current = {
      isLoading: false,
      data: {
        assignments: [
          { id: 'e4', title: 'ABC', status: 'assigned', dueDate: null, createdAt: null },
        ],
      },
    }
    open('/client/assignments/e4/work?from=https%3A%2F%2Fevil.example')

    expect(screen.getByRole('link', { name: /Quay lại danh sách bài tập/ })).toHaveAttribute(
      'href',
      '/client/exercises',
    )
  })

  it('báo rõ khi bài không còn tồn tại', async () => {
    request.mockResolvedValue({ assignment: null })
    open('/client/assignments/missing/work')
    expect(
      await screen.findByRole('heading', { name: 'Không tìm thấy bài tập' }),
    ).toBeInTheDocument()
  })
})
