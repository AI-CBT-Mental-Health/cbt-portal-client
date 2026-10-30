import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ChatInboxList } from './ChatInboxList'

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (selector) => {
    const state = { activeThread: null, setActiveThread: vi.fn() }
    return selector ? selector(state) : state
  },
}))

vi.mock('../data/useChatSocket.js', () => ({
  useChatThreads: () => ({
    threads: [
      {
        id: 'sup-1',
        kind: 'supervision',
        clientId: 'c1',
        counselorId: null,
        supervisorId: 's1',
        clientAlias: 'Vượt qua sợ hãi',
        counselorName: null,
        lastMessageAt: '2026-10-30T09:00:00Z',
        clientUnreadCount: 0,
        counselorUnreadCount: 0,
      },
      {
        id: 'care-1',
        kind: 'care',
        clientId: 'c1',
        counselorId: 't1',
        supervisorId: null,
        clientAlias: 'Vượt qua sợ hãi',
        counselorName: 'Trần Hà',
        lastMessageAt: '2026-10-29T09:00:00Z',
        clientUnreadCount: 0,
        counselorUnreadCount: 0,
      },
    ],
    totalUnread: 0,
    isLoading: false,
    error: null,
  }),
}))

describe('ChatInboxList — thread giám sát ở góc nhìn client', () => {
  it('thread giám sát hiện "Giám sát viên", không hiện nhãn "Bác sĩ"', () => {
    const html = renderToString(<ChatInboxList viewpoint="client" />)
    expect(html).toContain('Giám sát viên')
    expect(html).toContain('>GS<')
    expect(html).toContain('Kênh giám sát')
    expect(html).not.toContain('>Bác sĩ<')
  })

  it('thread chăm sóc vẫn hiện tên bác sĩ', () => {
    const html = renderToString(<ChatInboxList viewpoint="client" />)
    expect(html).toContain('Trần Hà')
  })
})
