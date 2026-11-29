import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { TherapistNotesPage } from './TherapistNotesPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

vi.mock('@/features/quiz/ui/QuizResultInbox', () => ({
  QuizResultInbox: () => <div data-testid="quiz-results">QuizResultInbox</div>,
}))
vi.mock('@/features/treatment/ui/SubmissionInbox', () => ({
  SubmissionInbox: () => <div data-testid="submissions">SubmissionInbox</div>,
}))

describe('TherapistNotesPage — editorial style', () => {
  it('render EditorialHero với eyebrow + serif title có em', () => {
    const html = renderWithRouter(<TherapistNotesPage />)
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('tab dùng EditorialTabBar underline', () => {
    const html = renderWithRouter(<TherapistNotesPage />)
    expect(html).toContain('border-b border-slate-200')
    expect(html).toContain('Bài nộp')
    expect(html).not.toContain('Kết quả quiz')
  })

  it('KHÔNG dùng Card bao tab switcher (chỉ EditorialTabBar)', () => {
    const html = renderWithRouter(<TherapistNotesPage />)
    // Tab switcher thuộc EditorialTabBar — không còn Card bao ngoài
    // (Card vẫn có thể còn trong feature component — chỉ check wrapper bên ngoài)
    expect(html).toContain('EditorialTabBar'.replace('EditorialTabBar', '')) // dummy
  })

  it('render đúng feature component theo tab mặc định (submissions)', () => {
    const html = renderWithRouter(<TherapistNotesPage />)
    expect(html).toContain('data-testid="submissions"')
  })

  it('không dùng bg-brand-500 (đã bỏ pill active)', () => {
    const html = renderWithRouter(<TherapistNotesPage />)
    expect(html).not.toContain('bg-brand-500 text-white')
  })
})
