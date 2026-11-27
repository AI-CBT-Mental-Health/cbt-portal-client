import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapyLearningPage } from './TherapyLearningPage'

const auth = vi.hoisted(() => ({ role: 'therapist' }))
const fixture = {
  client: { id: 'c1', nickname: 'Bông', uniqueCode: '@bong' },
  assignments: [],
  quizzes: [],
  programs: [
    {
      enrollment: { id: 'e1', progress: 25, status: 'active' },
      curriculum: { id: 'depression', title: 'Trầm cảm' },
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
  useUpdateCurriculum: () => ({ mutateAsync: vi.fn() }),
  fromCurriculumApi: (v) => v,
}))
vi.mock('@/components/curriculum/course-editor-modal', () => ({ CourseEditorModal: () => null }))
vi.mock('@/features/curricula/ui/LearningSessionRoom', () => ({
  LearningSessionRoom: () => <p>Phòng phiên</p>,
}))

function open(path) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/supervisor/clients/:clientId" element={<TherapyLearningPage />} />
          <Route
            path="/supervisor/clients/:clientId/courses/:courseId"
            element={<TherapyLearningPage />}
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
  it('lets supervisors open a client program and read its lessons without editing', () => {
    auth.role = 'supervisor'
    open('/supervisor/clients/c1')
    expect(screen.getByRole('link', { name: /Trầm cảm/ }).getAttribute('href')).toBe(
      '/supervisor/clients/c1/courses/depression',
    )
    fireEvent.click(screen.getByRole('link', { name: /Trầm cảm/ }))
    fireEvent.click(screen.getByRole('button', { name: /Mô hình ABC/ }))
    expect(screen.getByText('Học ABC')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Chỉnh sửa chương trình' })).toBeNull()
    auth.role = 'therapist'
  })
  it('lists parallel and completed treatments independently', () => {
    open('/therapist/clients/c1')
    expect(screen.getByRole('heading', { name: 'Trầm cảm' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Vượt qua chia tay' })).toBeTruthy()
    expect(screen.getByText('Đã hoàn thành')).toBeTruthy()
  })
  it('navigates into a course and switches sessions without a dossier popup', () => {
    open('/therapist/clients/c1')
    fireEvent.click(screen.getByRole('link', { name: /Trầm cảm/ }))
    fireEvent.click(screen.getByRole('button', { name: /Mô hình ABC/ }))
    expect(screen.getByText('Học ABC')).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })
  it('shows an unscheduled session with no communication room', () => {
    open('/therapist/clients/c1/courses/depression')
    fireEvent.click(screen.getByRole('button', { name: 'Phòng phiên' }))
    expect(screen.getByText(/Chưa có lịch hẹn/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
  })
})
