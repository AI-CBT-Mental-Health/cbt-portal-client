import { render, screen, fireEvent, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientCurriculumPage } from './ClientCurriculumPage'

vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: () => ({ data: { materials: [] } }),
  useMutation: () => ({ mutate: vi.fn() }),
}))
vi.mock('@/features/quiz/data/useQuizzes', () => ({
  useAssignQuiz: () => ({ mutateAsync: vi.fn() }),
  useCreateQuiz: () => ({ mutateAsync: vi.fn() }),
}))
const state = vi.hoisted(() => ({ programs: [], loading: false }))
vi.mock('@/features/curricula/data/useLearning', () => ({
  useLearning: () => ({
    data: { client: { id: 'c-1' }, programs: state.programs, assignments: [], quizzes: [] },
    isLoading: state.loading,
  }),
}))
vi.mock('@/features/curricula/data/useMyCurricula', () => ({
  useUpdateCurriculum: () => ({ mutateAsync: vi.fn() }),
  fromCurriculumApi: (value) => value,
}))
vi.mock('@/features/curricula/ui/LearningSessionRoom', () => ({ LearningSessionRoom: () => null }))
vi.mock('@/components/curriculum/course-editor-modal', () => ({ CourseEditorModal: () => null }))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'c-1', role: 'client' } }),
}))

function program(id, status = 'active', progress = 0) {
  return {
    enrollment: { id: `e-${id}`, status, progress },
    curriculum: { id, title: `Chương trình ${id}` },
    sessions: [
      { number: 1, title: 'Buổi đầu', objectives: [], agenda: [], materials: [] },
      { number: 2, title: 'Buổi hai', objectives: [], agenda: [], materials: [] },
    ],
    appointments: [],
  }
}
function open(path = '/client/sessions') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/client/sessions" element={<ClientCurriculumPage />} />
        <Route path="/client/sessions/courses/:courseId" element={<ClientCurriculumPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('ClientCurriculumPage LMS', () => {
  beforeEach(() => {
    state.programs = []
    state.loading = false
  })
  it('hiển thị trạng thái tải', () => {
    state.loading = true
    open()
    expect(screen.getByRole('status').textContent).toContain('Đang tải')
  })
  it('hiển thị trạng thái chưa được giao chương trình', () => {
    open()
    expect(screen.getByText('Chưa có chương trình điều trị được giao.')).toBeTruthy()
  })
  it('hiển thị chương trình đang điều trị và đã hoàn thành độc lập', () => {
    state.programs = [program('A'), program('B', 'completed', 100)]
    open()
    expect(screen.getByRole('link', { name: /Chương trình A/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: /Chương trình B/ })).toBeTruthy()
    const completedCard = screen.getByRole('link', { name: /Chương trình B/ }).closest('article')
    expect(within(completedCard).getByText('Đã hoàn thành')).toBeTruthy()
  })
  it('mở thẳng khóa tương ứng với lời mời trong chat', async () => {
    state.programs = [program('A'), program('B')]
    open('/client/sessions?invitation=e-B')
    expect(await screen.findByRole('heading', { name: 'Chương trình B' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Buổi đầu/ }))
    expect(screen.getByRole('heading', { name: 'Buổi đầu' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Vào chương trình/ })).toBeNull()
  })
  it('lời mời chưa chấp nhận chỉ mở màn hình chờ xác nhận', async () => {
    state.programs = [program('A', 'pending')]
    open('/client/sessions?invitation=e-A')
    expect(await screen.findByRole('heading', { name: 'Chờ xác nhận tham gia' })).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Buổi đầu' })).toBeNull()
    expect(screen.getByRole('link', { name: /Mở tin nhắn/ })).toBeTruthy()
  })
  it('lời mời không tồn tại vẫn hiển thị danh sách chương trình', () => {
    state.programs = [program('A')]
    open('/client/sessions?invitation=missing')
    expect(screen.getByRole('link', { name: /Chương trình A/ })).toBeTruthy()
  })
  it('chuyển buổi bằng dàn ý và điều hướng trước sau', () => {
    state.programs = [program('A')]
    open('/client/sessions/courses/A?sessionNumber=1')
    expect(
      screen.getByRole('button', { name: 'Chuyển đến buổi 1' }).getAttribute('aria-current'),
    ).toBe('page')
    fireEvent.click(screen.getByRole('button', { name: /Buổi tiếp theo/ }))
    expect(screen.getByRole('heading', { name: 'Buổi hai' })).toBeTruthy()
    expect(
      screen.getByRole('button', { name: 'Chuyển đến buổi 2' }).getAttribute('aria-current'),
    ).toBe('page')
    fireEvent.click(screen.getByRole('button', { name: /Buổi trước/ }))
    expect(screen.getByRole('heading', { name: 'Buổi đầu' })).toBeTruthy()
  })
  it('mở khóa học và chọn nội dung buổi trong cùng không gian học', () => {
    state.programs = [program('A', 'active', 50)]
    open()
    fireEvent.click(screen.getByRole('link', { name: /Chương trình A/ }))
    expect(
      screen
        .getByRole('progressbar', { name: 'Tiến độ chương trình' })
        .getAttribute('aria-valuenow'),
    ).toBe('50')
    fireEvent.click(screen.getByRole('button', { name: /Buổi hai/ }))
    expect(screen.getByRole('heading', { name: 'Buổi hai' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Chỉnh sửa chương trình/ })).toBeNull()
  })
})
