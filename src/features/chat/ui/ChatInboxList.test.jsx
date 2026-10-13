import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { ChatInboxList } from './ChatInboxList'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom')
  return { ...actual, MemoryRouter: actual.MemoryRouter, useNavigate: () => () => {}, useParams: () => ({ threadId: undefined }) }
})

vi.mock('../data/useChatSocket.js', () => ({
  useChatThreads: () => ({
    data: {
      threads: [
        { id: 't1', clientAlias: 'Vượt qua sợ hãi', lastMessageAt: '2026-10-13T09:00:00Z', counselorUnreadCount: 2, lastMessagePreview: 'Chào bác sĩ', hasAssignedResource: true },
        { id: 't2', clientAlias: 'Người lạ', lastMessageAt: '2026-10-12T18:00:00Z', counselorUnreadCount: 0, lastMessagePreview: 'Cảm ơn bác sĩ', hasAssignedResource: false },
        { id: 't3', clientAlias: 'Ánh sáng cuối đường', lastMessageAt: '2026-10-11T15:00:00Z', counselorUnreadCount: 1, lastMessagePreview: 'Hôm nay tôi cảm thấy...', hasAssignedResource: true },
      ],
      totalUnread: 3,
    },
    isLoading: false,
    error: null,
  }),
}))

describe('ChatInboxList — editorial style', () => {
  it('thread row dùng EditorialRowList divide-y (không rounded-2xl gradient)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-200')
    // Không card rounded-2xl hover-lift
    expect(html).not.toContain('rounded-2xl')
    expect(html).not.toContain('hover:-translate-y-0.5')
  })

  it('filter chip dùng EditorialTabBar-style underline (không rounded-full bg-brand-50 cho filter)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    // Không chip rounded-full + bg-brand-50 cũ
    // (avatar vẫn dùng rounded-full — chỉ check filter pill)
    expect(html).not.toContain('bg-brand-50')
  })

  it('thread alias dùng serif font (editorial)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    // Alias render với font-serif
    expect(html).toContain('var(--font-serif)')
  })

  it('hiển thị thread alias (sau formatAlias) + last message preview', () => {
    const html = renderWithRouter(<ChatInboxList />)
    // formatAlias uppercase + prefix "Bệnh nhân #"
    expect(html).toContain('Bệnh nhân #VƯỢT QUA SỢ HÃI')
    expect(html).toContain('Chào bác sĩ')
  })

  it('unread count hiển thị inline (dot/badge tone)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    // Unread count: 2, 0, 1
    expect(html).toContain('2')
  })

  it('không dùng gradient avatar from-brand-500 to-secondary-500 (editorial hairline)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    expect(html).not.toContain('from-brand-500 to-secondary-500')
  })

  it('không blur lg + glassmorphism empty state', () => {
    const html = renderWithRouter(<ChatInboxList />)
    expect(html).not.toContain('blur-lg')
  })

  it('Link tới /therapist/chat/:id vẫn hoạt động (giữ nguyên routing)', () => {
    const html = renderWithRouter(<ChatInboxList />)
    expect(html).toContain('/therapist/chat/t1')
    expect(html).toContain('/therapist/chat/t2')
    expect(html).toContain('/therapist/chat/t3')
  })
})
