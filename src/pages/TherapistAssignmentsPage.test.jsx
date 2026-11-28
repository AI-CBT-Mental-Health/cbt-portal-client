import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistAssignmentsPage } from './TherapistAssignmentsPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return {
    ...actual,
    MemoryRouter: actual.MemoryRouter,
    useNavigate: () => () => {},
    useParams: () => ({}),
  }
})
vi.mock('@/features/quiz/data/useQuizzes', () => ({
  useQuizzes: () => ({
    data: {
      assignments: [
        {
          id: 'a1',
          quizTitle: 'Thought Record',
          clientName: 'Trần A',
          status: 'assigned',
          dueDate: '2026-10-20',
          score: null,
        },
        {
          id: 'a2',
          quizTitle: 'ABC Model',
          clientName: 'Nguyễn B',
          status: 'completed',
          dueDate: '2026-10-10',
          score: 85,
        },
        {
          id: 'a3',
          quizTitle: 'SOLVED',
          clientName: 'Lê C',
          status: 'overdue',
          dueDate: '2026-10-08',
          score: 0,
        },
      ],
    },
    isLoading: false,
  }),
}))
vi.mock('@/features/curricula/data/useCurricula', () => ({
  useCurricula: () => ({ data: { curricula: [] } }),
}))
vi.mock('@/features/quiz/data/useQuizAssignment', () => ({
  useQuizAssignment: () => ({ handleQuizSubmit: () => {} }),
}))
vi.mock('@/features/quiz/ui/QuizBuilder', () => ({
  QuizBuilder: () => <div data-testid="quiz-builder">QuizBuilder</div>,
}))
vi.mock('@/features/quiz/ui/QuizAssignmentDialog', () => ({
  QuizAssignmentDialog: () => null,
}))

describe('TherapistAssignmentsPage — editorial style', () => {
  it('render EditorialHero với serif title + em', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('stats dùng EditorialStat (4 stat cells, serif tabular-nums)', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    // 4 stats: Tổng / Đã nộp / Quá hạn / Điểm TB
    expect(html).toContain('Đã giao')
    expect(html).toContain('Đã nộp')
    expect(html).toContain('Quá hạn')
    expect(html).toContain('Điểm trung bình')
    // Số tabular, caption không uppercase
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('tracking-[0.16em]')
  })

  it('tab dùng EditorialTabBar underline', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('border-b border-slate-200')
    expect(html).toContain('Bài tập đã giao')
    expect(html).toContain('Soạn mới')
  })

  it('bộ lọc trạng thái là segmented control có đếm số', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).not.toMatch(/border-b-2[^"]*border-slate-900/)
    // Số quá hạn phụ thuộc ngày chạy test (dueDate so với now) — chỉ kiểm tra có đếm.
    expect(html).toMatch(/Quá hạn \(\d+\)/)
    expect(html).toMatch(/aria-pressed="true"[^>]*>Tất cả \(3\)/)
  })

  it('KHÔNG dùng <Card> bao mỗi stat (4 stat card) — chỉ dùng EditorialStat', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).not.toContain('rounded-[var(--radius-card)]')
    expect(html).not.toContain('shadow-[var(--shadow-card)]')
  })

  it('assignment row dùng EditorialRowList divide-y', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
  })

  it('hiển thị quiz title + client name', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('Thought Record')
    expect(html).toContain('Trần A')
  })

  it('CTA "Giao bài mới" là nút thật (mở dialog), không phải link tự trỏ về chính trang', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toMatch(/<button[^>]*>.*Giao bài mới/)
    expect(html).not.toContain('href="/therapist/assignments"')
  })

  it('trạng thái mỗi bài hiển thị bằng Badge', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    expect(html).toContain('bg-[rgba(255,59,48,0.12)]') // overdue → danger badge
    expect(html).toContain('bg-[rgba(52,199,89,0.14)]') // completed → success badge
  })

  it('không gradient hero bg-eduwell', () => {
    const html = renderWithRouter(<TherapistAssignmentsPage />)
    // Trừ compose tab wizard box (đã chỉnh) — không có bg-eduwell ở hero
    // Wizard có thể còn dùng — chỉ check main page hero
    expect(html).not.toContain('from-brand-50 to-white')
  })
})
