import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ClientCurriculumPage } from './ClientCurriculumPage'

const state = vi.hoisted(() => ({ enrollments: [], loading: false }))

vi.mock('@/features/curricula/data/useClientEnrollments', () => ({
  useClientEnrollments: () => ({
    data: { enrollments: state.enrollments },
    isLoading: state.loading,
  }),
}))

vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurriculum: (id) => ({
    isLoading: false,
    data: {
      title: `Chương trình ${id}`,
      shortTitle: id,
      sessions: [
        { number: 1, title: 'Buổi đầu', objectives: [] },
        { number: 2, title: 'Buổi hai', objectives: [] },
      ],
      techniques: [],
    },
  }),
}))

vi.mock('@/features/curricula/data/useSessionStudy', () => ({
  useSessionReviews: () => ({ data: [], isLoading: false }),
  useSessionStudyContent: () => ({ data: undefined, isLoading: false }),
  useSubmitSessionReview: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'c-1' } }),
}))

const render = () =>
  renderToString(
    <MemoryRouter>
      <ClientCurriculumPage />
    </MemoryRouter>,
  ).replace(/<!--.*?-->/g, '')

describe('ClientCurriculumPage', () => {
  beforeEach(() => {
    state.enrollments = []
    state.loading = false
  })

  it('đang tải thì hiện trạng thái tải', () => {
    state.loading = true
    expect(render()).toContain('Đang tải chương trình')
  })

  it('chưa có enrollment thì hiện trạng thái rỗng kèm lối vào chat', () => {
    const html = render()
    expect(html).toContain('Chưa có chương trình')
    expect(html).toContain('href="/client/chat"')
  })

  it('mỗi enrollment là một roadmap, đếm đúng số chương trình', () => {
    state.enrollments = [
      { id: 'e1', curriculumId: 'A', status: 'active', progress: 0, createdAt: '2026-01-01' },
      { id: 'e2', curriculumId: 'B', status: 'active', progress: 50, createdAt: '2026-02-01' },
    ]
    const html = render()
    expect(html).toContain('2 chương trình do tham vấn viên giao')
    expect((html.match(/<article/g) ?? []).length).toBe(2)
  })

  it('gộp enrollment trùng curriculum, ưu tiên active', () => {
    state.enrollments = [
      { id: 'e1', curriculumId: 'A', status: 'completed', progress: 100, createdAt: '2026-03-01' },
      { id: 'e2', curriculumId: 'A', status: 'active', progress: 0, createdAt: '2026-01-01' },
    ]
    const html = render()
    expect((html.match(/<article/g) ?? []).length).toBe(1)
    expect(html).toContain('1 chương trình do tham vấn viên giao')
  })

  it('dùng progress từ enrollment để xác định buổi hiện tại', () => {
    state.enrollments = [
      { id: 'e1', curriculumId: 'A', status: 'active', progress: 50, createdAt: '2026-01-01' },
    ]
    const html = render()
    expect(html).toMatch(/<h3[^>]*>Buổi hai<\/h3>/)
  })
})
