import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { AssignmentCalendar } from './AssignmentCalendar'

vi.mock('./LessonWorksheet', () => ({
  LessonWorksheet: ({ exercise }) => <p>Bài đang mở: {exercise.title}</p>,
}))
const assignments = [
  { id: 'a', title: 'Nhật ký cảm xúc', dueDate: '2026-11-30', status: 'assigned' },
  { id: 'b', title: 'Thư giãn', dueDate: '2026-11-29', status: 'submitted' },
  { id: 'c', title: 'Không hạn', dueDate: null, status: 'assigned' },
]
describe('AssignmentCalendar', () => {
  it('shows deadlines, submission status and assignments without a deadline', () => {
    render(
      <MemoryRouter initialEntries={['/?date=2026-11-29']}>
        <AssignmentCalendar assignments={assignments} />
      </MemoryRouter>,
    )
    expect(screen.getByText('1/3 bài đã nộp')).toBeInTheDocument()
    expect(screen.getByText('Nhật ký cảm xúc · Chưa nộp')).toBeInTheDocument()
    expect(screen.getByText('Thư giãn · Đã nộp')).toBeInTheDocument()
    expect(screen.getByText('Không hạn')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Nhật ký cảm xúc · Chưa nộp'))
    expect(screen.getByText('Bài đang mở: Nhật ký cảm xúc')).toBeInTheDocument()
  })
})
