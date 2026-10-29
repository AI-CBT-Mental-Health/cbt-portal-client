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

  it('feature chip (Mã hoá E2E / Ẩn danh / Giao bài inline) dùng editorial hairline', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    // Chip cũ: rounded-full border (pill) — editorial chỉ border-b underline
    expect(html).not.toContain('rounded-full')
  })

  it('quick stat row (Hôm nay / Chờ phản hồi / Đã giao) là EditorialStat 3-up', () => {
    const html = renderWithRouter(<CounselorChatInboxPage />)
    // EditorialStat: text-4xl font-semibold tabular-nums
    expect(html).toMatch(/text-4xl/)
    expect(html).toContain('tabular-nums')
  })
})
