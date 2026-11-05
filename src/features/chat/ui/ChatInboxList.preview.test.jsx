import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { ChatInboxList } from './ChatInboxList'

/**
 * Preview tin nhắn cuối trong hộp thư:
 *  - Prefix "Bạn: " khi tin cuối do chính người xem gửi.
 *  - "Chưa có tin nhắn" khi thread chưa có tin nào.
 */

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: (selector) => {
    const state = { activeThread: null, setActiveThread: vi.fn() }
    return selector ? selector(state) : state
  },
}))

const viewer = { user: null }
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => (selector ? selector(viewer) : viewer),
}))

const threads = [
  {
    id: 't-from-counselor',
    clientAlias: 'AAA',
    lastMessageAt: '2026-10-13T09:00:00Z',
    counselorUnreadCount: 0,
    lastMessagePreview: 'Tôi đã làm bài tập',
    lastMessageSenderRole: 'counselor',
    hasAssignedResource: false,
  },
  {
    id: 't-from-client',
    clientAlias: 'BBB',
    lastMessageAt: '2026-10-13T09:00:00Z',
    counselorUnreadCount: 1,
    lastMessagePreview: 'Bác sĩ ơi tôi khó ngủ',
    lastMessageSenderRole: 'client',
    hasAssignedResource: false,
  },
  {
    id: 't-empty',
    clientAlias: 'CCC',
    lastMessageAt: null,
    counselorUnreadCount: 0,
    lastMessagePreview: null,
    lastMessageSenderRole: null,
    hasAssignedResource: false,
  },
]

vi.mock('../data/useChatSocket.js', () => ({
  useChatThreads: () => ({
    threads,
    totalUnread: 1,
    isLoading: false,
    error: null,
  }),
}))

function renderList() {
  return renderToString(<ChatInboxList />)
}

/**
 * React SSR chèn `<!-- -->` giữa 2 node text → so khớp phải bỏ qua marker.
 */
function previewTexts(html) {
  return html
    .split('data-testid="chat-thread-preview"')
    .slice(1)
    .map((chunk) => chunk.split('</div>')[0].replace(/<!-- -->/g, ''))
}

describe('ChatInboxList — preview tin nhắn cuối', () => {
  it('observer (chưa đăng nhập) → không prefix "Bạn: "', () => {
    const previews = previewTexts(renderList())
    expect(previews.join('|')).not.toContain('Bạn:')
  })

  it('bác sĩ xem → prefix "Bạn: " cho tin của chính mình, không prefix cho tin của client', () => {
    viewer.user = { id: 'b1', role: 'therapist' }
    const previews = previewTexts(renderList())
    expect(previews[0]).toContain('Bạn: Tôi đã làm bài tập')
    expect(previews[1]).toContain('Bác sĩ ơi tôi khó ngủ')
    expect(previews[1]).not.toContain('Bạn:')
    viewer.user = null
  })

  it('client xem → prefix "Bạn: " cho tin của chính mình, không prefix cho tin của bác sĩ', () => {
    viewer.user = { id: 'c1', role: 'client' }
    const previews = previewTexts(renderList())
    expect(previews[0]).toContain('Tôi đã làm bài tập')
    expect(previews[0]).not.toContain('Bạn:')
    expect(previews[1]).toContain('Bạn: Bác sĩ ơi tôi khó ngủ')
    viewer.user = null
  })

  it('thread chưa có tin → hiện "Chưa có tin nhắn"', () => {
    const html = renderList()
    expect(html).toContain('Chưa có tin nhắn')
  })
})
