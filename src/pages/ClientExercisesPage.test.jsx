import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientExercisesPage } from './ClientExercisesPage'

const page = vi.hoisted(() => vi.fn())

vi.mock('@/features/clinical/data/useMyExercises', () => ({
  useMyExercisesPage: (...args) => page(...args),
}))
vi.mock('@/features/curricula/ui/AssignmentCalendar', () => ({
  AssignmentCalendar: ({ assignments }) => (
    <section aria-label="Lịch bài tập">{assignments.length} bài tập</section>
  ),
}))

function open(entries = ['/']) {
  return render(
    <MemoryRouter initialEntries={entries}>
      <Routes>
        <Route path="/" element={<ClientExercisesPage />} />
        <Route path="/client/assignments/:exerciseId/work" element={<p>Trang làm bài riêng</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  page.mockReset()
  page.mockImplementation(({ page: current = 1, limit } = {}) =>
    limit === 200
      ? {
          data: { exercises: [{ id: 'a1', title: 'Nhật ký', status: 'assigned' }], total: 1 },
          isLoading: false,
          isFetching: false,
          error: null,
        }
      : {
          data: {
            exercises: [{ id: 'a1', title: 'Nhật ký', status: 'assigned' }],
            total: 42,
            counts: { assigned: 40, submitted: 1, graded: 1 },
          },
          isLoading: false,
          isFetching: false,
          error: null,
          page: current,
        },
  )
})

describe('ClientExercisesPage', () => {
  it('mặc định hiện bài tập dạng list, mỗi bài là link tới trang làm bài riêng', () => {
    open()
    expect(screen.getByRole('heading', { name: 'Bài tập của tôi' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Nhật ký/ })).toHaveAttribute(
      'href',
      '/client/assignments/a1/work?from=%2F',
    )
    expect(screen.queryByRole('region', { name: 'Lịch bài tập' })).toBeNull()
  })

  it('yêu cầu BE trang đầu với số bài mỗi trang, không tải toàn bộ danh sách', () => {
    open()
    expect(page).toHaveBeenCalledWith(expect.objectContaining({ page: 1, limit: 20 }))
  })

  it('hiện tổng số bài và số đã hoàn thành của toàn bộ danh sách', () => {
    open()
    expect(screen.getByText('2/42 bài đã hoàn thành')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Danh sách/ })).toHaveTextContent('42')
  })

  it('có thanh phân trang để chuyển trang dữ liệu', () => {
    open()
    expect(screen.getByRole('navigation', { name: 'Phân trang danh sách' })).toBeInTheDocument()
    expect(screen.getByText(/Trang 1 \/ 3/)).toBeInTheDocument()
  })

  it('cho chuyển sang xem lịch bài tập', () => {
    open()
    fireEvent.click(screen.getByRole('tab', { name: /Lịch/ }))
    expect(screen.getByRole('region', { name: 'Lịch bài tập' })).toHaveTextContent('1 bài tập')
  })

  it('chuyển link thông báo cũ (?exerciseId=) sang trang làm bài riêng', () => {
    open(['/?exerciseId=a1'])
    expect(screen.getByText('Trang làm bài riêng')).toBeInTheDocument()
  })
})
