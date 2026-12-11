import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { SessionAssignments } from './SessionAssignments'

vi.mock('./AssignedExerciseActions', () => ({
  AssignedExerciseActions: ({ exercise }) => <button>Sửa {exercise.title}</button>,
}))
vi.mock('@/features/treatment/ui/SubmissionInbox', () => ({
  SubmissionInbox: ({ exerciseIds }) => (
    <div>
      <p>Chấm bài: {exerciseIds.join(',')}</p>
      <input aria-label="Nhận xét đang soạn" defaultValue="" />
      <input aria-label="Điểm đang nhập" type="number" defaultValue={0} />
    </div>
  ),
}))

const assignments = [
  { id: 'a', title: 'Nhật ký suy nghĩ', status: 'assigned' },
  { id: 'b', title: 'Lịch hoạt động', status: 'submitted' },
  { id: 'c', title: 'Thực hành', status: 'graded', gradeScore: 0 },
]

describe('SessionAssignments', () => {
  it('shows assigned work first, with accurate status totals including a zero score', () => {
    render(
      <SessionAssignments
        assignments={assignments}
        therapist
        clientId="client"
        sessionNumber={1}
        onAssign={vi.fn()}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Nhật ký suy nghĩ' })).toBeVisible()
    expect(screen.getByText('Đã chấm · 0/100')).toBeVisible()
    expect(screen.getByRole('tab', { name: /Chấm bài.*1/ })).toBeVisible()
    expect(screen.getByText(/Chấm bài: a/)).not.toBeVisible()
    fireEvent.mouseDown(screen.getByRole('tab', { name: /Chấm bài/ }), {
      button: 0,
      ctrlKey: false,
    })
    expect(screen.getByText('Chấm bài: a,b,c')).toBeVisible()
  })

  it('preserves grading drafts when switching tabs', () => {
    render(<SessionAssignments assignments={assignments} therapist sessionNumber={1} />)
    const switchTab = (name) =>
      fireEvent.mouseDown(screen.getByRole('tab', { name }), {
        button: 0,
        ctrlKey: false,
      })
    switchTab(/Chấm bài/)
    fireEvent.change(screen.getByLabelText('Nhận xét đang soạn'), { target: { value: 'Bản nháp' } })
    fireEvent.change(screen.getByLabelText('Điểm đang nhập'), { target: { value: '75' } })
    switchTab(/Bài đã giao/)
    switchTab(/Chấm bài/)
    expect(screen.getByLabelText('Nhận xét đang soạn')).toHaveValue('Bản nháp')
    expect(screen.getByLabelText('Điểm đang nhập')).toHaveValue(75)
  })

  it('preserves comparison symbols and decodes HTML entities in descriptions', () => {
    render(
      <SessionAssignments
        assignments={[
          { id: 'a', title: 'So sánh', description: 'A < B và C > D' },
          { id: 'b', title: 'HTML', description: '<p>Thở &amp; thư giãn</p>' },
        ]}
        sessionNumber={1}
      />,
    )
    expect(screen.getByText('A < B và C > D')).toBeVisible()
    expect(screen.getByText('Thở & thư giãn')).toBeVisible()
  })

  it('offers assignment creation from an empty lesson', () => {
    const onAssign = vi.fn()
    render(
      <SessionAssignments
        assignments={[]}
        therapist
        clientId="client"
        sessionNumber={1}
        onAssign={onAssign}
      />,
    )
    expect(screen.getByText('Buổi này chưa có bài tập')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập đầu tiên' }))
    expect(onAssign).toHaveBeenCalledOnce()
  })

  it('hides editing and grading controls for a read-only viewer', () => {
    render(<SessionAssignments assignments={assignments} sessionNumber={1} />)
    expect(screen.queryByRole('button', { name: /Giao bài/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Chấm bài/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Sửa/ })).not.toBeInTheDocument()
  })
})
