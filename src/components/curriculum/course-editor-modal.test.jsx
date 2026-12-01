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
    fireEvent.change(screen.getByLabelText('Khuyến nghị trước khi tham gia'), {
      target: { value: 'Chuẩn bị sổ' },
    })
    fireEvent.change(screen.getByLabelText('Tên người phụ trách / therapist'), {
      target: { value: 'Nguyễn An' },
    })
    fireEvent.change(screen.getByLabelText('Lời chứng thực được phép công bố'), {
      target: { value: 'Phản hồi được đồng ý' },
    })
    expect(
      Array.from(screen.getByLabelText('Hình thức buổi điều trị').options, (option) => option.text),
    ).toEqual(['Điện thoại', 'Nhắn tin', 'Kết hợp', 'Khác'])
    fireEvent.change(screen.getByLabelText('Hình thức buổi điều trị'), {
      target: { value: 'audio' },
    })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Người trưởng thành', exact: true }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Hoạt hóa hành vi', exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(
        expect.objectContaining({
          subtitle: 'Thực hành mỗi ngày',
          recommendations: 'Chuẩn bị sổ',
          facilitatorName: 'Nguyễn An',
          testimonials: 'Phản hồi được đồng ý',
          format: 'audio',
          populationSuitability: ['Người trưởng thành'],
          techniques: ['Hoạt hóa hành vi'],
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
