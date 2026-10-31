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
        clientAlias: 'rpj6',
        clientName: 'Client Demo',
        access: 'member',
        lastMessageAt: '2026-10-30T09:00:00Z',
        clientUnreadCount: 0,
        counselorUnreadCount: 1,
      },
      {
        id: 'care-1',
        kind: 'care',
        clientId: 'c2',
        counselorId: 't1',
        supervisorId: null,
        clientAlias: 'zz11',
        clientName: 'Nguyễn Văn B',
        counselorName: 'Trần Hà',
        access: 'observer',
        lastMessageAt: '2026-10-29T09:00:00Z',
        clientUnreadCount: 0,
        // Unread của bác sĩ — supervisor quan sát không được tính.
        counselorUnreadCount: 7,
      },
    ],
    isLoading: false,
    error: null,
  }),
}))

describe('ChatInboxList — góc nhìn giám sát viên', () => {
  it('hiện tên thật của bệnh nhân thay vì alias', () => {
    const html = renderToString(<ChatInboxList viewpoint="supervisor" />)
    expect(html).toContain('Client Demo')
    expect(html).toContain('Nguyễn Văn B')
    expect(html).not.toContain('Bệnh nhân #RPJ6')
  })

  it('thread quan sát có nhãn "Quan sát" kèm tên bác sĩ', () => {
    const html = renderToString(<ChatInboxList viewpoint="supervisor" />)
    expect(html).toContain('data-testid="chat-observer-badge"')
    expect(html).toContain('Trần Hà')
  })

  it('không cộng unread của bác sĩ vào thread quan sát', () => {
    const html = renderToString(<ChatInboxList viewpoint="supervisor" />)
    expect(html).not.toContain('7 chưa đọc')
    expect(html).toContain('1 chưa đọc')
  })
})
