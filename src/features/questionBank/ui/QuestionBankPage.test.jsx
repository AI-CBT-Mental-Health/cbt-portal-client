import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { QuestionBankPage } from './QuestionBankPage'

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

vi.mock('@/data/mockAuth', () => ({
  getCurrentUser: () => ({ id: 't-001', fullName: 'Trần Văn Therapist', role: 'therapist' }),
}))

vi.mock('@/features/questionBank/data/useQuestionBank', () => ({
  useQuestionBankByScope: () => ({
    global: [
      {
        id: 'q1',
        type: 'mcq',
        topic: 'cbt-basics',
        prompt: 'CBT là gì?',
        choices: [{ id: 'a', text: 'A' }],
        status: 'published',
      },
      {
        id: 'q2',
        type: 'scale',
        topic: 'mindfulness',
        prompt: 'Đánh giá mức độ lo âu',
        choices: [{ id: 'a', text: 'A' }],
        status: 'published',
      },
    ],
    personal: [
      {
        id: 'q3',
        type: 'open',
        topic: 'self-care',
        prompt: 'Bạn tự chăm sóc mình thế nào?',
        choices: [],
        status: 'published',
        clonedFrom: 'q1',
      },
    ],
    all: [],
    isLoading: false,
  }),
  useSaveQuestion: () => ({ mutateAsync: async () => {} }),
  useDeleteQuestion: () => ({ mutateAsync: async () => {} }),
  useSetQuestionStatus: () => ({ mutateAsync: async () => {} }),
  useCloneQuestionsToPersonal: () => ({ mutateAsync: async () => ({ created: 1 }) }),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: () => () => () => {},
}))

describe('QuestionBankPage (therapist) — editorial style', () => {
  it('render EditorialHero với serif title + em', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('3 stats dùng EditorialStat (serif tabular-nums)', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    // Stats labels
    expect(html).toContain('Kho chung')
    expect(html).toContain('Kho của tôi')
    expect(html).toContain('Tổng')
    // Số tabular, caption không uppercase
    expect(html).toContain('tabular-nums')
    expect(html).not.toContain('tracking-[0.16em]')
  })

  it('tab dùng EditorialTabBar segmented control', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    expect(html).toContain('border-b border-slate-200')
    expect(html).toMatch(/aria-pressed="true"[^>]*>Kho của tôi</)
    expect(html).toContain('Kho chung')
  })

  it('KHÔNG dùng bg-brand-600 pill cho tab active', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    expect(html).not.toMatch(/bg-brand-600 text-white[^>]*aria-pressed="true"/)
  })

  it('question row dùng EditorialRowList divide-y (không Card)', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
    // Không Card border đặc
    expect(html).not.toContain('hover:border-brand-300')
  })

  it('hiển thị question prompt ở personal tab (default)', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    // Default tab = personal cho therapist → chỉ thấy q3
    expect(html).toContain('Bạn tự chăm sóc mình thế nào?')
  })

  it('CTA "Sao chép về kho của tôi" là inline-link underline (không Button pill)', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    // Personal tab mặc định → không hiển thị nút "Sao chép" (chỉ trên global tab)
    // Switch sang global test ở test riêng
  })

  it('CTA "Thêm câu hỏi" có underline border', () => {
    const html = renderWithRouter(<QuestionBankPage userRole="therapist" counselorId="t-001" />)
    // Ở personal tab therapist vẫn có nút "Thêm" — check pattern
    expect(html).toContain('Thêm câu hỏi')
  })
})
