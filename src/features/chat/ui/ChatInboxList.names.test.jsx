// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
    expect(html).not.toContain('Nguyễn Văn B')
    expect(html).toContain('Chat riêng')
    expect(html).toContain('Quan sát điều trị')
    expect(html).not.toContain('Bệnh nhân #RPJ6')
  })

  it('không trộn hội thoại quan sát vào chat riêng mặc định', () => {
    const html = renderToString(<ChatInboxList viewpoint="supervisor" />)
    expect(html).not.toContain('data-testid="chat-observer-badge"')
    expect(html).not.toContain('Trần Hà')
  })

  it('chuyển qua quan sát và quay lại chat riêng bằng hai danh sách tách biệt', () => {
    render(<ChatInboxList viewpoint="supervisor" />)
    fireEvent.click(screen.getByRole('button', { name: /Quan sát điều trị/ }))
    expect(screen.getByText('Nguyễn Văn B')).toBeTruthy()
    expect(screen.queryByText('Client Demo')).toBeNull()
    expect(screen.getByText('Quan sát · Trần Hà')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Chưa đọc/ })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Chat riêng/ }))
    expect(screen.getByText('Client Demo')).toBeTruthy()
    expect(screen.queryByText('Nguyễn Văn B')).toBeNull()
    cleanup()
  })

  it('không cộng unread của bác sĩ vào thread quan sát', () => {
    const html = renderToString(<ChatInboxList viewpoint="supervisor" />)
    expect(html).not.toContain('7 chưa đọc')
    expect(html).toContain('1 chưa đọc')
  })
})
