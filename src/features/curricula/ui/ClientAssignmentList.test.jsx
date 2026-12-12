import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { ClientAssignmentList } from './ClientAssignmentList'

const assignments = [
  {
    id: 'a1',
    title: 'Đánh giá tâm trạng',
    description: '<p>Mô tả 4 sự kiện gần đây</p>',
    dueDate: '2026-12-20',
    status: 'assigned',
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  { id: 'a2', title: 'Đánh giá chức năng ABC', status: 'submitted', dueDate: null },
  { id: 'a3', title: 'Bài cũ', status: 'graded', gradeScore: 85, dueDate: '2026-11-01' },
]

function open(props = {}) {
  return render(
    <MemoryRouter>
      <ClientAssignmentList
        assignments={assignments}
        workHref={(exercise) => `/client/assignments/${exercise.id}/work`}
        {...props}
      />
    </MemoryRouter>,
  )
}

describe('ClientAssignmentList', () => {
  it('liệt kê từng bài dạng list, mỗi hàng là link mở trang làm bài riêng', () => {
    open()
    expect(screen.getByRole('region', { name: 'Bài tập của buổi' })).toBeInTheDocument()
    // List nằm trong ScrollView nên có thể chia thành nhiều trang — mỗi trang
    // một `<ol>`.
    expect(screen.getAllByRole('list').length).toBeGreaterThan(0)
    expect(screen.getByRole('link', { name: /Đánh giá tâm trạng/ })).toHaveAttribute(
      'href',
      '/client/assignments/a1/work',
    )
    expect(screen.getByRole('link', { name: /Đánh giá chức năng ABC/ })).toHaveAttribute(
      'href',
      '/client/assignments/a2/work',
    )
  })

  it('giữ danh sách trong khung cuộn của ScrollView thay vì kéo dài trang', () => {
    open()
    expect(screen.getByTestId('scroll-view-frame')).toBeInTheDocument()
    expect(screen.getByTestId('scroll-view')).toBeInTheDocument()
  })

  it('dùng tổng số bài của BE cho dòng "x/y bài đã hoàn thành"', () => {
    open({ assignments: assignments.slice(0, 1), totalCount: 12, doneCount: 7 })
    expect(screen.getByText('7/12 bài đã hoàn thành')).toBeInTheDocument()
  })

  it('hiện thanh phân trang khi trang truyền vào', () => {
    open({ pagination: <nav aria-label="Phân trang danh sách">Trang 1 / 2</nav> })
    expect(screen.getByRole('navigation', { name: 'Phân trang danh sách' })).toBeInTheDocument()
  })

  it('hiện trạng thái, điểm đã chấm, hạn nộp và thời điểm giao', () => {
    open()
    expect(screen.getByText('2/3 bài đã hoàn thành')).toBeInTheDocument()
    expect(screen.getByText('Chờ làm')).toBeInTheDocument()
    expect(screen.getByText('Đã nộp')).toBeInTheDocument()
    expect(screen.getByText('Đã chấm · 85/100')).toBeInTheDocument()
    expect(screen.getByText('Hạn nộp: 20/12/2026')).toBeInTheDocument()
    expect(screen.getByText('Không giới hạn hạn nộp')).toBeInTheDocument()
    expect(screen.getByText(/Giao /)).toBeInTheDocument()
  })

  it('không nhúng worksheet vào list — chỉ hiện mô tả ngắn', () => {
    open()
    expect(screen.getByText('Mô tả 4 sự kiện gần đây')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('báo rõ khi buổi chưa có bài tập', () => {
    open({ assignments: [] })
    expect(screen.getByText('Buổi này chưa có bài tập được giao.')).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
  })
})
