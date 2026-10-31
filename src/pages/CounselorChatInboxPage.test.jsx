import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { CounselorChatInboxPage } from './CounselorChatInboxPage'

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

vi.mock('@/features/chat/ui/ChatInboxList', () => ({
  ChatInboxList: () => <div data-testid="chat-list">List</div>,
}))

describe('CounselorChatInboxPage — editorial style', () => {
  it('empty state dùng EditorialHero (sans + em màu thương hiệu) thay vì glassmorphism card', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    // Khi không có threadId → render EmptyInboxState
    expect(html).toMatch(/<em[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
  })

  it('KHÔNG dùng gradient bg-eduwell + decorative blobs (đã bỏ glassmorphism)', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    // Glassmorphism cũ có bg-eduwell + blur-3xl blob
    expect(html).not.toContain('bg-eduwell')
    expect(html).not.toContain('blur-3xl')
  })

  it('layout 2-cột: aside thread list + main thread/empty', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    // Aside render ChatInboxList (data-testid="chat-list")
    expect(html).toContain('data-testid="chat-list"')
  })

  it('sidebar header có eyebrow chữ thường màu thương hiệu (không uppercase)', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    expect(html).toContain('text-brand-700')
    expect(html).not.toContain('uppercase tracking-[0.18em]')
  })

  it('empty state KHÔNG hiển thị số liệu giả (0/0/0) và không có ô tìm kiếm trang trí', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    expect(html).not.toContain('Chờ phản hồi')
    expect(html).not.toContain('Ctrl K')
  })

  it('sidebar dùng large title "Tin nhắn" và hairline divider', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    expect(html).toMatch(/<h1[^>]*font-bold[^>]*>Tin nhắn<\/h1>/)
    expect(html).toContain('border-slate-900/[0.06]')
  })
})
