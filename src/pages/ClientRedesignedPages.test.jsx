import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { ClientArticlesPage } from './ClientArticlesPage'
import { ClientCurriculumPage } from './ClientCurriculumPage'
import { ClientQuizzesPage } from './ClientQuizzesPage'

function render(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>).replace(/<!--.*?-->/g, '')
}

const ASSIGNMENTS = [
  { id: 'a1', quizTitle: 'Quiz chưa làm', dueDate: '2099-01-01', status: 'assigned' },
  { id: 'a2', quizTitle: 'Quiz đang làm', dueDate: '2099-01-01', status: 'in_progress' },
  { id: 'a3', quizTitle: 'Quiz xong', dueDate: '2099-01-01', status: 'completed', score: 88 },
  { id: 'a4', quizTitle: 'Quiz trễ hạn', dueDate: '2000-01-01', status: 'assigned' },
]

const ARTICLES = [
  {
    id: 'r1',
    title: 'Bài nổi bật X',
    category: 'Lo âu',
    author: 'TS A',
    readTime: 5,
    excerpt: 'Tóm tắt X',
  },
  {
    id: 'r2',
    title: 'Bài thường Y',
    category: 'Giấc ngủ',
    author: 'TS B',
    readTime: 3,
    excerpt: 'Tóm tắt Y',
  },
]

const CURRICULUM = {
  title: 'Chương trình lo âu',
  shortTitle: 'CBT-A',
  summary: 'Tóm tắt chương trình',
  sessionCount: 3,
  sessionDurationMin: 50,
  techniques: ['Ghi nhật ký suy nghĩ'],
  sessions: [
    { number: 1, title: 'Làm quen', objectives: ['Mục tiêu một'] },
    { number: 2, title: 'Nhận diện', objectives: [] },
    { number: 3, title: 'Thực hành', objectives: [] },
  ],
}

vi.mock('@/features/quiz/data/useQuizzes', () => ({
  useMyAssignments: () => ({ assignments: ASSIGNMENTS, isLoading: false }),
}))

vi.mock('@/features/articles/data/useArticles', () => ({
  useArticles: () => ({ data: ARTICLES, isLoading: false }),
}))

vi.mock('@/features/curricula/data/useClientEnrollments', () => ({
  useClientEnrollments: () => ({
    data: { enrollments: [{ id: 'e1', curriculumId: 'c1', status: 'active', progress: 34 }] },
    isLoading: false,
  }),
}))

vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurriculum: () => ({ data: CURRICULUM, isLoading: false }),
}))

vi.mock('@/features/curricula/data/useSessionStudy', () => ({
  useSessionReviews: () => ({ data: [], isLoading: false }),
  useSessionStudyContent: () => ({ data: undefined, isLoading: false }),
  useSubmitSessionReview: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'u1' } }),
}))

describe('ClientQuizzesPage', () => {
  it('gom assignment vào ba nhóm và hiện badge trạng thái', () => {
    const html = render(<ClientQuizzesPage />)
    expect(html).toContain('Quiz chưa làm')
    expect(html).toContain('Quiz đang làm')
    expect(html).toContain('Quiz xong')
    expect(html).toContain('Điểm: 88%')
  })

  it('bài quá hạn hiện badge Quá hạn', () => {
    expect(render(<ClientQuizzesPage />)).toContain('Quá hạn')
  })

  it('mỗi nhóm là danh sách có role="list" và link tới bài làm', () => {
    const html = render(<ClientQuizzesPage />)
    expect(html).toContain('role="list"')
    expect(html).toContain('href="/client/quizzes/a1"')
  })

  it('không còn inject <style> inline', () => {
    expect(render(<ClientQuizzesPage />)).not.toContain('<style')
  })
})

describe('ClientArticlesPage', () => {
  it('bài đầu là bài nổi bật, bài còn lại là thẻ trong danh sách', () => {
    const html = render(<ClientArticlesPage />)
    expect(html).toContain('Bài nổi bật · Lo âu')
    expect(html).toContain('Bài thường Y')
    expect(html).toContain('href="/client/articles/r2"')
  })

  it('có đúng một h1', () => {
    const html = render(<ClientArticlesPage />)
    expect(html.match(/<h1/g)).toHaveLength(1)
  })
})

describe('ClientCurriculumPage', () => {
  it('hiện tiến độ, lộ trình và kỹ thuật của chương trình đã giao', () => {
    const html = render(<ClientCurriculumPage />)
    expect(html).toContain('Chương trình lo âu')
    expect(html).toContain('34%')
    expect(html).toContain('aria-label="Lộ trình các buổi"')
    expect(html).toContain('Buổi 3: Thực hành')
    expect(html).toContain('Ghi nhật ký suy nghĩ')
  })

  it('đánh dấu buổi hiện tại bằng aria-current="step"', () => {
    const html = render(<ClientCurriculumPage />)
    expect(html.match(/aria-current="step"/g)).toHaveLength(1)
  })

  it('thứ bậc heading không nhảy cấp (h1 → h2 → h3)', () => {
    const html = render(<ClientCurriculumPage />)
    expect(html.match(/<h1/g)).toHaveLength(1)
    expect(html).toContain('<h2')
    expect(html).toContain('<h3')
    expect(html).not.toContain('<h4')
    expect(html.indexOf('<h1')).toBeLessThan(html.indexOf('<h2'))
    expect(html.indexOf('<h2')).toBeLessThan(html.indexOf('<h3'))
  })
})
