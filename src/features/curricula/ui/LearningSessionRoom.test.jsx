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
  ChatThread: ({ readOnlyOverride }) => <p>{readOnlyOverride ? 'Chat chỉ đọc' : 'Chat đang mở'}</p>,
}))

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
describe('learning session room', () => {
  it('allows participants to call in an open appointment', () => {
    render(<LearningSessionRoom sessionId="s1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Gọi thoại' }))
    expect(state.startCall).toHaveBeenCalledWith(
      expect.objectContaining({ threadId: 'thread', peerId: 'client' }),
    )
    expect(screen.getByText('Chat đang mở')).toBeTruthy()
  })
  it.each(['scheduled', 'closed'])('locks communication for %s appointments', (status) => {
    state.room = { ...state.room, canInteract: false, status }
    render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
    expect(screen.getByText('Chat chỉ đọc')).toBeTruthy()
  })
  it('requires therapist confirmation to end the session', () => {
    render(<LearningSessionRoom sessionId="s1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Kết thúc phiên' }))
    expect(state.endSession).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hoàn thành buổi điều trị' }))
    expect(state.endSession).toHaveBeenCalledWith(
      { id: 's1', status: 'completed' },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    )
  })
  it('hangs up when an active appointment closes', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed' }
    state.callState = { status: 'active', threadId: 'thread' }
    render(<LearningSessionRoom sessionId="s1" />)
    expect(state.hangup).toHaveBeenCalled()
  })
  it('keeps recording playback available in a closed room', () => {
    state.room = {
      ...state.room,
      canInteract: false,
      recordings: [{ id: 'r1', durationSeconds: 30, createdAt: '2026-11-27T02:00:00Z' }],
    }
    const { container } = render(<LearningSessionRoom sessionId="s1" />)
    const audio = container.querySelector('audio')
    expect(audio.getAttribute('src')).toContain('/sessions/s1/recordings/r1')
    expect(audio.getAttribute('crossorigin')).toBe('use-credentials')
  })
  it('shows a compact honest empty state after a session with no activity', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed', calls: [] }
    state.messages = []
    render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByText('Buổi này chưa có nội dung trao đổi')).toBeTruthy()
    expect(screen.queryByText('Chat chỉ đọc')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Lịch sử cuộc gọi' })).toBeNull()
  })
  it('keeps chat available when the open room has no messages yet', () => {
    state.messages = []
    render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByText('Chat đang mở')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Gọi thoại' })).toBeEnabled()
  })
  it('shows call history without an empty chat panel', () => {
    state.room = {
      ...state.room,
      canInteract: false,
      status: 'closed',
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z' }],
    }
    state.messages = []
    render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByText('Không có tin nhắn trong buổi này.')).toBeTruthy()
    expect(screen.queryByText('Chat chỉ đọc')).toBeNull()
    expect(screen.getByRole('region', { name: 'Lịch sử cuộc gọi' })).toBeTruthy()
  })
  it('does not report empty history while loading or on failure', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed' }
    state.messages = []
    state.historyLoading = true
    const { rerender } = render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.queryByText('Buổi này chưa có nội dung trao đổi')).toBeNull()
    state.historyLoading = false
    state.historyError = new Error('Mất kết nối')
    rerender(<LearningSessionRoom sessionId="s1" />)
    expect(screen.queryByText('Buổi này chưa có nội dung trao đổi')).toBeNull()
  })
  it('shows loading and failures explicitly', () => {
    state.loading = true
    const { rerender } = render(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByRole('status')).toBeTruthy()
    state.loading = false
    state.error = new Error('Không được phép')
    rerender(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByRole('alert').textContent).toBe('Không được phép')
  })
})
