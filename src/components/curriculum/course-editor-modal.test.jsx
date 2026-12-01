import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CourseEditorModal } from './course-editor-modal'

vi.mock('@/features/curricula/ui/SessionContentEditor', () => ({
  SessionContentEditor: () => null,
}))

describe('CourseEditorModal course information', () => {
  it('saves course information alongside existing sessions', async () => {
    const save = vi.fn().mockResolvedValue({})
    const close = vi.fn()
    render(
      <CourseEditorModal
        open
        course={{
          id: 'cur-1',
          title: 'CBT',
          outcomes: ['Mục tiêu cũ'],
          sessions: [{ number: 1, title: 'Bắt đầu' }],
        }}
        onSave={save}
        onClose={close}
      />,
    )
    fireEvent.change(screen.getByLabelText('Phụ đề'), { target: { value: 'Thực hành mỗi ngày' } })
    fireEvent.change(screen.getByLabelText('Cấp độ'), { target: { value: 'Cơ bản' } })
    fireEvent.change(screen.getByLabelText('Thời gian hoàn thành'), { target: { value: '8 tuần' } })
    fireEvent.change(screen.getByLabelText('Kết quả mong đợi'), {
      target: { value: 'Nhận diện suy nghĩ\n\nThực hành CBT' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          subtitle: 'Thực hành mỗi ngày',
          level: 'Cơ bản',
          durationLabel: '8 tuần',
          outcomes: ['Nhận diện suy nghĩ', 'Thực hành CBT'],
          sessions: [expect.objectContaining({ title: 'Bắt đầu' })],
        }),
      ),
    )
    expect(close).toHaveBeenCalled()
  })
})
