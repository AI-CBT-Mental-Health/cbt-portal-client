/**
 * Regression: phòng phiên riêng (LearningSessionRoom) phải DÙNG LẠI layout
 * chat chuẩn, không tự dựng một layout song song.
 *
 *  - ChatThread nằm trong vùng `min-h-0 flex-1` → chiếm hết chiều cao còn
 *    lại (fill available height) thay vì chiều cao cố định hardcode.
 *  - Header + actions + vùng cuộn tin nhắn + composer giữ nguyên như chat
 *    thường (dùng chung ChatThreadShell).
 *  - Vẫn giữ các điều khiển riêng của phiên: gọi thoại, mời vào phiên, kết
 *    thúc phiên (chỉ tham vấn viên), và cờ chỉ đọc khi phiên không mở.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { LearningSessionRoom } from './LearningSessionRoom'

const state = vi.hoisted(() => ({
  messages: [],
  historyLoading: false,
  historyError: null,
  room: null,
  error: null,
  loading: false,
  startCall: vi.fn(),
  hangup: vi.fn(),
  endSession: vi.fn(),
  callState: { status: 'idle', threadId: null },
}))

vi.mock('@/features/chat/data/useChatSocket', () => ({
  useChatHistory: () => ({
    data: { messages: state.messages },
    isLoading: state.historyLoading,
    error: state.historyError,
  }),
}))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useUpdateSession: () => ({ mutate: state.endSession, isPending: false, error: null }),
}))
vi.mock('../data/useLearning', () => ({
  useLearningRoom: () => ({ data: state.room, error: state.error, isLoading: state.loading }),
}))
vi.mock('@/features/chat/data/voiceCallContext', () => ({
  useVoiceCall: () => ({
    available: true,
    state: state.callState,
    startCall: state.startCall,
    hangup: state.hangup,
  }),
}))
vi.mock('@/stores/authStore', () => ({
  useAuthStore: (selector) => selector({ user: { id: 'therapist' } }),
}))
vi.mock('@/features/chat/ui/ChatThread', () => ({
  ChatThread: ({ readOnlyOverride }) => (
    <p>{readOnlyOverride ? 'Chat chỉ đọc' : 'Chat đang mở'}</p>
  ),
}))

function renderRoom(sessionId = 's1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <LearningSessionRoom sessionId={sessionId} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  state.room = {
    canInteract: true,
    status: 'open',
    chatThreadId: 'thread',
    session: { clientId: 'client', counselorId: 'therapist' },
    recordings: [],
  }
  state.messages = [{ id: 'm1', content: 'Trao đổi' }]
  state.historyLoading = false
  state.historyError = null
  state.error = null
  state.loading = false
  state.callState = { status: 'idle', threadId: null }
  vi.clearAllMocks()
})

describe('phòng phiên dùng lại layout chat chuẩn', () => {
  it('đặt chat trong vùng co giãn theo chiều cao còn lại, không hardcode chiều cao', () => {
    const { container } = renderRoom()
    const chat = screen.getByText('Chat đang mở')
    // Vỏ chat phải là vùng `min-h-0 flex-1` (fill height), không phải div
    // chiều cao cố định (ví dụ `h-[min(32.5rem,65dvh)]`).
    const region = chat.closest('[data-testid="chat-thread-region"]')
    expect(region).toBeTruthy()
    expect(region.className).toContain('flex-1')
    expect(region.className).toContain('min-h-0')
    // Không còn wrapper với chiều cao cố định.
    expect(container.querySelector('.h-\\[min\\(32\\.5rem\\,65dvh\\)\\]')).toBeNull()
  })

  it('bọc phòng phiên trong cùng vỏ shell dùng chung với chat thường', () => {
    renderRoom()
    expect(screen.getByTestId('chat-shell')).toBeTruthy()
    // Vỏ shell phải là cột flex cao đầy: header + vùng chat cuộn + composer.
    const shell = screen.getByTestId('chat-shell')
    expect(shell.className).toContain('flex-col')
    expect(shell.className).toContain('min-h-0')
  })

  it('giữ header của phòng phiên trong vùng header của shell', () => {
    renderRoom()
    const header = screen.getByRole('heading', { name: 'Phòng phiên riêng' })
    const shell = screen.getByTestId('chat-shell')
    expect(shell.contains(header)).toBe(true)
    // Header là khối cố định (không co lại) → vùng chat mới nhận phần cao còn lại.
    expect(header.closest('header').className).toContain('shrink-0')
  })

  it('giữ nút gọi thoại trong header của phòng phiên', () => {
    renderRoom()
    const header = screen.getByRole('heading', { name: 'Phòng phiên riêng' }).closest('header')
    const call = screen.getByRole('button', { name: 'Gọi thoại' })
    expect(header.contains(call)).toBe(true)
  })

  it('giữ điều khiển riêng của phiên: mời vào phiên và kết thúc phiên', () => {
    renderRoom()
    expect(screen.getByRole('button', { name: /Gửi lời mời/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Kết thúc phiên' })).toBeTruthy()
  })

  it('giữ cờ chỉ đọc khi phiên không cho phép trao đổi', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed' }
    renderRoom()
    expect(screen.getByText('Chat chỉ đọc')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
  })

  it('vẫn treo cuộc gọi khi phiên bị đóng trong lúc đang gọi', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed' }
    state.callState = { status: 'active', threadId: 'thread' }
    renderRoom()
    expect(state.hangup).toHaveBeenCalled()
  })

  it('giữ yêu cầu xác nhận của tham vấn viên trước khi kết thúc phiên', () => {
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Kết thúc phiên' }))
    expect(state.endSession).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hoàn thành buổi điều trị' }))
    expect(state.endSession).toHaveBeenCalledWith(
      { id: 's1', status: 'completed' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })
})

describe('chiều cao phòng phiên — không được co nhỏ theo nội dung', () => {
  it('phòng phiên có chiều cao tối thiểu để đọc thoải mái', () => {
    renderRoom()
    const surface = screen.getByTestId('session-room-host')
    expect(surface).toBeTruthy()
    // Không được để phòng chat co lại theo nội dung (rỗng thì chỉ vài chục px).
    // Cần một sàn chiều cao tối thiểu để danh sách tin nhắn có không gian đọc.
    // Sàn này do CSS đặt (`.care-portal.css`) — class `session-room-host` là
    // hook để rule CSS bám vào.
    expect(surface.className).toContain('session-room-host')
  })

  it('phòng phiên chiếm chiều cao còn lại của vùng chứa nó', () => {
    renderRoom()
    const surface = screen.getByTestId('session-room-host')
    // `flex-1` + `min-h-0` → co giãn theo cha, không tự co nhỏ theo nội dung.
    expect(surface.className).toContain('flex-1')
    expect(surface.className).toContain('min-h-0')
    expect(surface.className).toContain('flex-col')
  })

  it('vùng chat cuộn nằm trong vùng co giãn, không có chiều cao cứng', () => {
    const { container } = renderRoom()
    const region = screen.getByTestId('chat-thread-region')
    expect(region.className).toContain('flex-1')
    expect(region.className).toContain('min-h-0')
    // `h-[...]` / `min-h-[...]` cứng trên vùng chat sẽ chặn co giãn.
    expect(region.className).not.toMatch(/\bh-\[/)
    expect(region.className).not.toMatch(/\bmin-h-\[/)
    expect(container.querySelector('.h-\\[min\\(')).toBeNull()
  })
})
