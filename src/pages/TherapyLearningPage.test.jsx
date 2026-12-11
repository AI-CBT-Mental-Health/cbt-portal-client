import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapyLearningPage } from './TherapyLearningPage'

const acceptEnrollment = vi.hoisted(() => vi.fn())
vi.mock('@/core/http/httpClient', () => ({ apiFetch: (...args) => acceptEnrollment(...args) }))

const auth = vi.hoisted(() => ({ role: 'therapist' }))
const saveCurriculum = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const fixture = {
  client: { id: 'c1', nickname: 'Bông', uniqueCode: '@bong' },
  assignments: [],
  quizzes: [],
  programs: [
    {
      enrollment: { id: 'e1', progress: 25, status: 'active' },
      curriculum: { id: 'depression', title: 'Trầm cảm', authorCounselorId: 't1' },
      sessions: [
        {
          number: 1,
          title: 'Nhận diện cảm xúc',
          objectives: ['Hiểu cảm xúc'],
          agenda: ['Thảo luận'],
          materials: [],
        },
        {
          number: 2,
          title: 'Mô hình ABC',
          objectives: ['Hiểu ABC'],
          agenda: [],
          materials: [],
          lessonPlan: '<p>Học ABC</p>',
        },
      ],
      appointments: [],
    },
    {
      enrollment: { id: 'e2', progress: 100, status: 'completed' },
      curriculum: { id: 'breakup', title: 'Vượt qua chia tay' },
      sessions: [],
      appointments: [],
    },
  ],
}
vi.mock('@/features/curricula/data/useLearning', () => ({ useLearning: () => ({ data: fixture }) }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (select) => select({ user: { id: 't1', role: auth.role } }),
}))
vi.mock('@/features/curricula/data/useMyCurricula', () => ({
  useUpdateCurriculum: () => ({ mutateAsync: saveCurriculum }),
  fromCurriculumApi: (v) => v,
}))
vi.mock('./TherapistCoursesPage', () => ({
  TherapistCoursesPage: ({ clientId, embedded }) => (
    <p>
      Kho điều trị {clientId} {embedded ? 'tích hợp' : ''}
    </p>
  ),
}))
vi.mock('@/components/curriculum/course-editor-modal', () => ({ CourseEditorModal: () => null }))
vi.mock('@/features/curricula/ui/SessionContentEditor', () => ({
  SessionContentEditor: () => <p>Trình soạn kế hoạch và tài liệu</p>,
}))
vi.mock('@/features/treatment/ui/SubmissionInbox', () => ({
  SubmissionInbox: () => <p>Bài nộp</p>,
}))
vi.mock('@/features/curricula/ui/LearningSessionRoom', () => ({
  LearningSessionRoom: () => <p>Phòng phiên</p>,
}))

function open(path) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/client/sessions" element={<TherapyLearningPage />} />
          <Route path="/client/sessions/courses/:courseId" element={<TherapyLearningPage />} />
          <Route
            path="/client/sessions/courses/:courseId/workspace"
            element={<TherapyLearningPage workspace />}
          />
          <Route path="/supervisor/clients/:clientId" element={<TherapyLearningPage />} />
          <Route
            path="/supervisor/clients/:clientId/courses/:courseId"
            element={<TherapyLearningPage />}
          />
          <Route
            path="/supervisor/clients/:clientId/courses/:courseId/workspace"
            element={<TherapyLearningPage workspace />}
          />
          <Route
            path="/therapist/clients/:clientId/courses/:courseId/workspace"
            element={<TherapyLearningPage workspace />}
          />
          <Route
            path="/therapist/clients/:clientId/courses/:courseId/assignments/new"
            element={<p>Trang soạn bài tập</p>}
          />
          <Route path="/therapist/clients/:clientId" element={<TherapyLearningPage />} />
          <Route
            path="/therapist/clients/:clientId/courses/:courseId"
            element={<TherapyLearningPage />}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
describe('client therapy learning journey', () => {
  it('hides cancelled appointments whose scheduled time has passed', () => {
    auth.role = 'client'
    fixture.programs[0].appointments = [
      {
        id: 'cancelled-past',
        sessionNumber: 1,
        status: 'cancelled',
        scheduledAt: '2026-12-03T07:00:00.000Z',
      },
      {
        id: 'cancelled-future',
        sessionNumber: 2,
        status: 'cancelled',
        scheduledAt: '2026-12-20T07:00:00.000Z',
      },
    ]
    try {
      open('/client/sessions')
      expect(screen.getByRole('region', { name: 'Thông báo lịch hẹn đã hủy' })).toBeTruthy()
      expect(screen.queryByText(/Buổi 1/)).toBeNull()
      expect(screen.getByText(/Buổi 2/)).toBeTruthy()
    } finally {
      fixture.programs[0].appointments = []
      auth.role = 'therapist'
    }
  })

  it('chỉ hiển thị trong kho client sau khi tham gia tại trang chi tiết', async () => {
    auth.role = 'client'
    fixture.programs[0].enrollment.status = 'pending'
    acceptEnrollment.mockImplementation(async () => {
      fixture.programs[0].enrollment.status = 'active'
      return { id: 'e1', status: 'active' }
    })
    let view
    try {
      view = open('/client/sessions')
      expect(screen.queryByRole('link', { name: /Trầm cảm/ })).toBeNull()
      view.unmount()
      view = open('/client/sessions/courses/depression/workspace')
      expect(screen.getByRole('region', { name: 'Giới thiệu chương trình' })).toBeTruthy()
      expect(screen.queryByLabelText('Dàn ý chương trình')).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: 'Tham gia lộ trình' }))
      await waitFor(() =>
        expect(acceptEnrollment).toHaveBeenCalledWith('/curricula/enrollments/e1/accept', {
          method: 'POST',
        }),
      )
      await waitFor(() =>
        expect(screen.getByRole('region', { name: 'Danh sách phiên điều trị' })).toBeTruthy(),
      )
      view.unmount()
      view = open('/client/sessions')
      expect(screen.getByRole('link', { name: /Trầm cảm/ })).toBeTruthy()
    } finally {
      view?.unmount()
      fixture.programs[0].enrollment.status = 'active'
      auth.role = 'therapist'
    }
  })
  it('keeps the introduction separate until entering the treatment workspace', () => {
    auth.role = 'therapist'
    open('/therapist/clients/c1/courses/depression')
    expect(screen.getByRole('region', { name: 'Giới thiệu chương trình' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Danh sách phiên điều trị' })).toBeNull()
    expect(screen.queryByLabelText('Dàn ý chương trình')).toBeNull()
    expect(screen.queryByText('Hành trình của bạn')).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: /Vào lộ trình điều trị|Tiếp tục lộ trình/ }))
    expect(screen.getByRole('region', { name: 'Danh sách phiên điều trị' })).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Giới thiệu chương trình' })).toBeNull()
  })
  it('does not embed a static AI panel in the client workspace', () => {
    auth.role = 'therapist'
    open('/therapist/clients/c1')
    expect(screen.queryByRole('heading', { name: 'Chuẩn bị buổi gặp cùng AI' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Tạo gợi ý AI' })).toBeNull()
  })
  it('lets supervisors open a client program and read its lessons without editing', () => {
    auth.role = 'supervisor'
    open('/supervisor/clients/c1')
    expect(screen.getByRole('link', { name: /Trầm cảm/ }).getAttribute('href')).toBe(
      '/supervisor/clients/c1/courses/depression',
    )
    fireEvent.click(screen.getByRole('link', { name: /Trầm cảm/ }))
    fireEvent.click(screen.getByRole('link', { name: /Vào lộ trình điều trị|Tiếp tục lộ trình/ }))
    fireEvent.click(screen.getByRole('button', { name: /Mô hình ABC/ }))
    expect(screen.getByText('Học ABC')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Chỉnh sửa chương trình' })).toBeNull()
    auth.role = 'therapist'
  })
  it('keeps the program library outside the client treatment page', () => {
    auth.role = 'therapist'
    open('/therapist/clients/c1')
    expect(screen.queryByText('Kho điều trị c1 tích hợp')).toBeNull()
  })
  it('does not expose the program library to supervisors', () => {
    auth.role = 'supervisor'
    open('/supervisor/clients/c1')
    expect(screen.queryByText(/Kho điều trị/)).toBeNull()
    auth.role = 'therapist'
  })
  it('lists parallel and completed treatments independently', () => {
    open('/therapist/clients/c1')
    expect(screen.getByRole('heading', { name: 'Trầm cảm' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Vượt qua chia tay' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Đã hoàn thành/, pressed: false })).toBeTruthy()
    expect(screen.getAllByText('Đã hoàn thành').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('button', { name: /Đã hoàn thành/, pressed: false }))
    expect(screen.getByRole('button', { name: /Đã hoàn thành/, pressed: true })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Trầm cảm' })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Vượt qua chia tay' })).toBeTruthy()
  })
  it('navigates into a course and switches sessions without a dossier popup', () => {
    open('/therapist/clients/c1')
    fireEvent.click(screen.getByRole('link', { name: /Trầm cảm/ }))
    fireEvent.click(screen.getByRole('link', { name: /Vào lộ trình điều trị|Tiếp tục lộ trình/ }))
    fireEvent.click(screen.getByRole('button', { name: /Mô hình ABC/ }))
    expect(screen.getByText('Học ABC')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('shows only the session catalog until a lesson is opened, then returns to it', () => {
    open('/therapist/clients/c1/courses/depression/workspace')
    expect(screen.getByRole('region', { name: 'Danh sách phiên điều trị' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Phòng phiên' })).toBeNull()
    expect(screen.queryByText('Học ABC')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Mô hình ABC/ }))
    expect(screen.getByText('Học ABC')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Danh sách phiên điều trị' })).toBeNull()
    fireEvent.click(screen.getByRole('link', { name: 'Nội dung chương trình' }))
    expect(screen.getByRole('region', { name: 'Danh sách phiên điều trị' })).toBeTruthy()
    expect(screen.queryByText('Học ABC')).toBeNull()
  })
  it('edits the current lesson inline and can cancel without a program popup', () => {
    auth.role = 'therapist'
    open('/therapist/clients/c1/courses/depression?sessionNumber=1')
    fireEvent.click(screen.getByRole('button', { name: 'Sửa nội dung buổi này' }))
    expect(screen.getByRole('textbox', { name: 'Tên buổi' }).value).toBe('Nhận diện cảm xúc')
    expect(screen.getByText('Trình soạn kế hoạch và tài liệu')).toBeTruthy()
    expect(screen.getByRole('dialog')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Hủy chỉnh sửa' }))
    expect(screen.getByRole('button', { name: 'Sửa nội dung buổi này' })).toBeTruthy()
  })
  it('saves only the edited lesson while preserving the other lesson numbers and content', async () => {
    open('/therapist/clients/c1/courses/depression?sessionNumber=1')
    fireEvent.click(screen.getByRole('button', { name: 'Sửa nội dung buổi này' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Tên buổi' }), {
      target: { value: 'Mục tiêu mới' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu buổi' }))
    expect(saveCurriculum).toHaveBeenLastCalledWith({
      id: 'depression',
      patch: {
        ...fixture.programs[0].curriculum,
        sessions: [
          { ...fixture.programs[0].sessions[0], title: 'Mục tiêu mới' },
          fixture.programs[0].sessions[1],
        ],
      },
    })
    await screen.findByRole('button', { name: 'Sửa nội dung buổi này' })
  })
  it('adds a lesson from the catalog without leaving the page', () => {
    open('/therapist/clients/c1/courses/depression/workspace')
    fireEvent.click(screen.getByRole('button', { name: 'Thêm buổi' }))
    expect(screen.getByRole('heading', { name: 'Chỉnh sửa buổi 3' })).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Tên buổi' }).value).toBe('')
  })
  it('filters lesson content and opens lesson editing in a popup', () => {
    open('/therapist/clients/c1/courses/depression/workspace')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Tìm nội dung chương trình' }), {
      target: { value: 'ABC' },
    })
    expect(screen.queryByRole('button', { name: /Nhận diện cảm xúc/ })).toBeNull()
    expect(screen.getByRole('button', { name: /Mô hình ABC/ })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Sửa buổi 2' }))
    expect(screen.getByRole('dialog')).toBeTruthy()
    expect(screen.getByRole('textbox', { name: 'Tên buổi' }).value).toBe('Mô hình ABC')
  })
  it('deletes selected lessons after confirmation without renumbering the remaining lesson', async () => {
    open('/therapist/clients/c1/courses/depression/workspace')
    fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn buổi 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xóa đã chọn' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận xóa buổi' }))
    expect(saveCurriculum).toHaveBeenLastCalledWith({
      id: 'depression',
      patch: { ...fixture.programs[0].curriculum, sessions: [fixture.programs[0].sessions[1]] },
    })
    await screen.findByRole('button', { name: 'Xóa đã chọn' })
  })
  it('protects appointments from lesson deletion and offers cancellation', () => {
    const program = fixture.programs[0]
    program.appointments = [
      { id: 'scheduled-1', sessionNumber: 1, status: 'scheduled' },
      { id: 'completed-2', sessionNumber: 2, status: 'completed' },
    ]
    try {
      open('/therapist/clients/c1/courses/depression/workspace')
      expect(screen.getByRole('checkbox', { name: 'Chọn buổi 1' }).disabled).toBe(true)
      expect(screen.getByRole('checkbox', { name: 'Chọn buổi 2' }).disabled).toBe(true)
      expect(screen.getByText('Có lịch hẹn')).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: 'Hủy lịch hẹn' }))
      expect(screen.getByRole('textbox', { name: 'Lý do hủy lịch' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Xác nhận hủy và thông báo' }).disabled).toBe(true)
    } finally {
      program.appointments = []
    }
  })
  it('opens assignment composition on a dedicated page, not a dialog', () => {
    open('/therapist/clients/c1/courses/depression?sessionNumber=1')
    fireEvent.click(screen.getByRole('button', { name: 'Bài tập trị liệu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Giao bài tập' }))
    // Soạn bài tập là route riêng — không còn popup nào được mở.
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('Trang soạn bài tập')).toBeTruthy()
  })
  it('shows an unscheduled session with no communication room', () => {
    open('/therapist/clients/c1/courses/depression?sessionNumber=1')
    fireEvent.click(screen.getByRole('button', { name: 'Phòng phiên' }))
    expect(screen.getByText(/Chưa có lịch hẹn/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
  })
})
