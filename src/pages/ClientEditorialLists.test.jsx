/**
 * Test semantic list cho các danh sách editorial của client.
 *
 * ## V�� sao cần test
 *
 * Tailwind v4 preflight đặt `list-style: none` cho `ol`/`ul`:
 *
 *   node_modules/tailwindcss/preflight.css:202-205
 *     ol, ul, menu { list-style: none; margin: 0; padding: 0; }
 *
 * Safari (và một số AT) coi `<ol>`/`<ul>` mất marker là **không còn là list**
 * → mất vai trò "list" trong accessibility tree, browser loại bỏ khỏi
 * "list of items" khi user bật reader mode / rotor.
 *
 * Chuẩn WAI-ARIA khuyến nghị: thêm `role="list"` vào container và
 * `role="listitem"` vào từng item để khôi phục ngữ nghĩa danh sách.
 *
 * ## Phạm vi test
 *
 * - `ClientMyRequestsPage` — danh sách yêu cầu (rows "Bị từ chối"...)
 * - `ClientCounselorsPage` — danh sách tham vấn viên xếp hạng (MATCH %)
 * - `ClientChatPage` — khung chat cố định, chỉ danh sách tin nhắn scroll
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'

import { ClientChatPage } from './ClientChatPage'
import { ClientCounselorsPage } from './ClientCounselorsPage'
import { ClientMyRequestsPage } from './ClientMyRequestsPage'

function renderWithRouter(element) {
  return renderToString(<MemoryRouter>{element}</MemoryRouter>)
}

// ─── Mock: hooks của từng page ───

vi.mock('@/features/connection-requests/data/useConnectionRequests', () => ({
  filterPending: (list) => list.filter((r) => r?.status === 'pending'),
  useMyConnectionRequests: () => ({
    data: {
      requests: [
        {
          id: 'r-declined-1',
          status: 'declined',
          counselorId: 't-001',
          counselorName: 'TS. L**** A**',
          createdAt: '2026-10-24T08:28:00.000Z',
          rejectionReason: 'E2E: kiem tra invalidate match cache',
          supervisorNote: 'E2E: kiem tra invalidate match cache',
        },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCancelConnectionRequest: () => ({ mutateAsync: vi.fn(), isPending: false, variables: null }),
  useTerminateConnectionRequest: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
    variables: null,
  }),
  useClientAcceptSuggestion: () => ({ mutateAsync: vi.fn(), isPending: false, variables: null }),
  useClientRejectSuggestion: () => ({ mutateAsync: vi.fn(), isPending: false, variables: null }),
}))

vi.mock('@/features/chat/data/useChatSocket', () => ({
  useCreateSupervisionThread: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useChatThreads: () => ({ data: { threads: [] } }),
  useCreateThread: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/features/counselors/data/useCounselors', () => ({
  useAiCounselorRecommendations: () => ({
    data: {
      status: 'ready',
      counselors: [
        {
          id: 't-001',
          fullName: 'ThS. P**** Đ**',
          title: 'Thạc sĩ Công tác xã hội',
          matchScore: 93,
          reasons: ['Căng thẳng'],
          specialties: ['Căng thẳng'],
          experienceWith: ['người trưởng thành'],
          sessionFee: 600000,
          crisisAvailable: true,
        },
      ],
    },
    isLoading: false,
    isError: false,
  }),
  useCounselorFallback: () => ({ data: { counselors: [] }, isLoading: false }),
}))

vi.mock('@/features/ai/data/useAi', () => ({
  useAiMatching: () => ({ data: { matches: [] }, isLoading: false }),
  useAiChatAnalyze: () => ({ mutate: vi.fn(), isPending: false }),
  useAiCrisisDetect: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/features/clinical/data/useClinical', () => ({
  useDetectCrisis: () => ({ mutate: vi.fn(), isPending: false }),
}))

vi.mock('@/features/crisis/data/useCrisisResources', () => ({
  useCrisisResources: () => ({ data: { hotlines: [] } }),
}))

vi.mock('@/features/dashboard/data/useDashboard', () => ({
  useClientDashboard: () => ({ data: { counselor: null } }),
}))

vi.mock('@/stores/activeThreadStore', () => ({
  useActiveThreadStore: () => vi.fn(),
}))

vi.mock('@/app/providers/toastStore', () => ({
  useToastStore: () => vi.fn(),
}))

describe('semantic list — ClientMyRequestsPage', () => {
  it('container danh sách có role="list"', () => {
    const html = renderWithRouter(<ClientMyRequestsPage />)
    expect(html).toContain('role="list"')
  })

  it('mỗi item có role="listitem"', () => {
    const html = renderWithRouter(<ClientMyRequestsPage />)
    expect(html).toContain('role="listitem"')
  })
})

describe('semantic list — ClientCounselorsPage', () => {
  it('container danh sách có role="list"', () => {
    const html = renderWithRouter(<ClientCounselorsPage />)
    expect(html).toContain('role="list"')
  })

  it('mỗi item có role="listitem"', () => {
    const html = renderWithRouter(<ClientCounselorsPage />)
    expect(html).toContain('role="listitem"')
  })
})

describe('semantic list — ClientChatPage', () => {
  it('danh sách tin nhắn có role="list"', () => {
    const html = renderWithRouter(<ClientChatPage />)
    expect(html).toContain('role="list"')
  })

  it('mỗi tin nhắn có role="listitem"', () => {
    const html = renderWithRouter(<ClientChatPage />)
    expect(html).toContain('role="listitem"')
  })
})

describe('khung chat cố định — ClientChatPage', () => {
  it('vùng chứa danh sách tin nhắn có overflow-y-auto (chỉ messages scroll)', () => {
    const html = renderWithRouter(<ClientChatPage />)
    expect(html).toMatch(/overflow-y-auto/)
  })

  it('khung chat có overflow-hidden để giữ layout cố định', () => {
    const html = renderWithRouter(<ClientChatPage />)
    expect(html).toContain('overflow-hidden')
  })

  it('root của trang chiều cao đầy đủ (h-full) để khung chat không bị đẩy dài', () => {
    const html = renderWithRouter(<ClientChatPage />)
    // Root element đầu tiên của page = container bọc toàn bộ khung chat.
    const rootTag = html.slice(0, html.indexOf('>') + 1)
    expect(rootTag).toContain('h-full')
    expect(rootTag).toContain('min-h-0')
  })

  it('vùng scroll của messages không phải vùng scroll của trang', () => {
    const html = renderWithRouter(<ClientChatPage />)
    // Vùng messages phải có `min-h-0 flex-1` để co giãn trong flex column
    // (thiếu min-h-0 → flex item không co lại → tràn ra ngoài khung).
    const msgSection = html.match(/<section[^>]*data-testid="ai-chat-message-list"[^>]*>/)
    expect(msgSection).not.toBeNull()
    expect(msgSection[0]).toContain('min-h-0')
    expect(msgSection[0]).toContain('flex-1')
  })
})
