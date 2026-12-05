import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { expect, it, vi } from 'vitest'

import { SessionDetailModal } from './SessionDetailModal'

vi.mock('@tanstack/react-query', () => ({
  useQuery: () => ({
    data: { enrollments: [{ curriculumId: 'course', counselorId: 't', status: 'active' }] },
  }),
}))
vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurricula: () => ({
    data: {
      curricula: [
        {
          id: 'course',
          title: 'Điều trị',
          sessions: [
            {
              number: 2,
              title: 'Hoạt hóa hành vi',
              durationMin: 45,
              moduleIds: ['provider-m13'],
              objectives: ['Theo dõi hoạt động'],
            },
          ],
        },
      ],
    },
  }),
}))
vi.mock('@/stores/authStore', () => ({ useAuthStore: (select) => select({ user: { id: 't' } }) }))
vi.mock('./ClientPickerField', () => ({ ClientPickerField: () => <p>Khách hàng đã chọn</p> }))
vi.mock('@/features/schedule/domain/conflictDetector', () => ({
  detectConflictsForSession: () => [],
  detectSeverity: () => 'none',
}))

it('does not preview or link a different session when the appointment has no session number', () => {
  render(
    <MemoryRouter>
      <SessionDetailModal
        open
        onClose={() => {}}
        session={{
          id: 'unlinked',
          clientId: 'c',
          courseId: 'course',
          sessionNumber: null,
          title: 'Lịch cũ',
          scheduledAt: '2026-12-06T02:00:00Z',
          duration: 50,
        }}
      />
    </MemoryRouter>,
  )
  expect(screen.queryByRole('link', { name: /Mở không gian trị liệu/ })).toBeNull()
  expect(screen.queryByText(/Xem trước buổi/)).toBeNull()
})

it('preserves saved content when only editing the appointment', async () => {
  const save = vi.fn().mockResolvedValue({})
  render(
    <MemoryRouter>
      <SessionDetailModal
        open
        onClose={() => {}}
        onSave={save}
        session={{
          id: 'saved',
          clientId: 'c',
          courseId: 'course',
          sessionNumber: 2,
          title: 'Nội dung đã thống nhất',
          moduleIds: ['provider-m01'],
          scheduledAt: '2026-12-06T02:00:00Z',
          duration: 50,
        }}
      />
    </MemoryRouter>,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa' }))
  fireEvent.click(screen.getByRole('button', { name: 'Lưu' }))
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Nội dung đã thống nhất', moduleIds: ['provider-m01'] }),
    ),
  )
})

it('inherits session content and saves it without requesting a title or modules again', async () => {
  const save = vi.fn().mockResolvedValue({})
  render(
    <MemoryRouter>
      <SessionDetailModal
        open
        isCreating
        onClose={() => {}}
        onSave={save}
        session={{
          id: 'new',
          clientId: 'c',
          courseId: 'course',
          sessionNumber: 2,
          title: '',
          moduleIds: ['provider-m01'],
          scheduledAt: '2026-12-06T02:00:00Z',
          duration: 50,
        }}
      />
    </MemoryRouter>,
  )
  expect(screen.queryByRole('button', { name: 'Chọn nội dung can thiệp CBT' })).toBeNull()
  expect(screen.queryByLabelText(/Tiêu đề/)).toBeNull()
  expect(screen.getByText(/Xem trước buổi 2/)).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Tạo phiên điều trị' }))
  await waitFor(() =>
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Hoạt hóa hành vi',
        moduleIds: ['provider-m13'],
        courseId: 'course',
        sessionNumber: 2,
      }),
    ),
  )
})
