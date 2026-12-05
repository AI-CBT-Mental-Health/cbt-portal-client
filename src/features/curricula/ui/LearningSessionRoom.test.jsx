import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { notify } from '@/components/ui/notify'

import { apiFetch } from '@/core/http/httpClient'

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
  invite: vi.fn(),
  inviteError: null,
  invitePending: false,
  endError: null,
  endPending: false,
  callState: { status: 'idle', threadId: null },
  chatThreadProps: null,
}))
vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    promise: vi.fn(),
    dismiss: vi.fn(),
  },
}))
vi.mock('@/core/http/httpClient', () => ({ apiFetch: vi.fn() }))
vi.mock('@/features/chat/data/useChatSocket', () => ({
  useChatHistory: () => ({
    data: { messages: state.messages },
    isLoading: state.historyLoading,
    error: state.historyError,
  }),
}))
vi.mock('@/features/schedule/data/useSchedule', () => ({
  useUpdateSession: () => ({
    mutate: (variables, callbacks) => {
      state.endSession(variables, callbacks)
      if (state.endError) callbacks?.onError?.(state.endError)
      else callbacks?.onSuccess?.(variables)
    },
    isPending: state.endPending,
    error: state.endError,
  }),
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
  ChatThread: (props) => {
    state.chatThreadProps = props
    return <p>{props.readOnlyOverride ? 'Chat chỉ đọc' : 'Chat đang mở'}</p>
  },
}))

/**
 * Render phòng phiên trong `QueryClientProvider` (component dùng `useQueryClient`).
 * `rerender` cũng phải bọc lại — nếu không sẽ mất provider và văng lỗi
 * "No QueryClient set".
 */
function renderRoom(sessionId = 's1') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return render(<LearningSessionRoom sessionId={sessionId} />, { wrapper })
}

/** Tin nhắn local do phòng phiên dựng (bản ghi âm + cuộc gọi không ghi âm). */
function localMessages() {
  return state.chatThreadProps?.localSystemMessages ?? []
}

beforeEach(() => {
  state.room = {
    canInteract: true,
    status: 'open',
    chatThreadId: 'thread',
    session: { clientId: 'client', counselorId: 'therapist' },
    calls: [],
    recordings: [],
  }
  state.messages = [{ id: 'm1', content: 'Trao đổi' }]
  state.historyLoading = false
  state.historyError = null
  state.error = null
  state.loading = false
  state.inviteError = null
  state.invitePending = false
  state.endError = null
  state.endPending = false
  state.callState = { status: 'idle', threadId: null }
  state.chatThreadProps = null
  vi.clearAllMocks()
  apiFetch.mockResolvedValue({ ok: true })
})
describe('learning session room', () => {
  it('allows participants to call in an open appointment', () => {
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Gọi thoại' }))
    expect(state.startCall).toHaveBeenCalledWith(
      expect.objectContaining({ threadId: 'thread', peerId: 'client' }),
    )
    expect(screen.getByText('Chat đang mở')).toBeTruthy()
  })
  it.each(['scheduled', 'closed'])('locks communication for %s appointments', (status) => {
    state.room = { ...state.room, canInteract: false, status }
    renderRoom()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
    expect(screen.getByText('Chat chỉ đọc')).toBeTruthy()
  })
  it('requires therapist confirmation to end the session', () => {
    renderRoom()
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
    renderRoom()
    expect(state.hangup).toHaveBeenCalled()
  })
  it('shows a compact honest empty state after a session with no activity', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed', calls: [] }
    state.messages = []
    renderRoom()
    expect(screen.getByText('Buổi này chưa có nội dung trao đổi')).toBeTruthy()
    expect(screen.queryByText('Chat chỉ đọc')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Gọi thoại' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Lịch sử cuộc gọi' })).toBeNull()
  })
  it('keeps chat available when the open room has no messages yet', () => {
    state.messages = []
    renderRoom()
    expect(screen.getByText('Chat đang mở')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Gọi thoại' })).toBeEnabled()
  })
  it('does not report empty history while loading or on failure', () => {
    state.room = { ...state.room, canInteract: false, status: 'closed' }
    state.messages = []
    state.historyLoading = true
    const { rerender } = renderRoom()
    expect(screen.queryByText('Buổi này chưa có nội dung trao đổi')).toBeNull()
    state.historyLoading = false
    state.historyError = new Error('Mất kết nối')
    rerender(<LearningSessionRoom sessionId="s1" />)
    expect(screen.queryByText('Buổi này chưa có nội dung trao đổi')).toBeNull()
  })
  it('shows loading and failures explicitly', () => {
    state.loading = true
    const { rerender } = renderRoom()
    expect(screen.getByRole('status')).toBeTruthy()
    state.loading = false
    state.error = new Error('Không được phép')
    rerender(<LearningSessionRoom sessionId="s1" />)
    expect(screen.getByRole('alert').textContent).toBe('Không được phép')
  })
})

describe('bản ghi âm và cuộc gọi trong dòng thời gian chat', () => {
  it('đưa bản ghi âm vào chat dưới dạng tin nhắn âm thanh với id ổn định', () => {
    state.room = {
      ...state.room,
      recordings: [
        {
          id: 'r1',
          callId: 'call1',
          durationSeconds: 30,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
      ],
    }
    renderRoom()
    const recording = localMessages().find((m) => m.id === 'call-recording-r1')
    expect(recording).toBeTruthy()
    expect(recording.recording).toEqual(
      expect.objectContaining({
        id: 'r1',
        sessionId: 's1',
        durationSeconds: 30,
        mime: 'audio/webm',
      }),
    )
    expect(recording.createdAt).toBe('2026-11-27T02:00:00Z')
  })
  it('bỏ khối lịch sử cuộc gọi riêng, bản ghi nằm trong chat', () => {
    state.room = {
      ...state.room,
      canInteract: false,
      status: 'closed',
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z' }],
      recordings: [
        {
          id: 'r1',
          callId: 'call1',
          durationSeconds: 30,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
      ],
    }
    renderRoom()
    expect(screen.queryByRole('region', { name: 'Lịch sử cuộc gọi' })).toBeNull()
    expect(screen.queryByText('Cuộc gọi và bản ghi âm')).toBeNull()
  })
  it('giữ chat mở trong phòng đã đóng khi có bản ghi dù lịch sử chat rỗng', () => {
    state.room = {
      ...state.room,
      canInteract: false,
      status: 'closed',
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z' }],
      recordings: [
        {
          id: 'r1',
          callId: 'call1',
          durationSeconds: 30,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
      ],
    }
    state.messages = []
    renderRoom()
    expect(screen.getByText('Chat chỉ đọc')).toBeTruthy()
    expect(localMessages().some((m) => m.id === 'call-recording-r1')).toBe(true)
  })
  it('giữ chat mở trong phòng đã đóng khi chỉ có cuộc gọi không bản ghi', () => {
    state.room = {
      ...state.room,
      canInteract: false,
      status: 'closed',
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z', endedAt: '2026-11-27T02:01:00Z' }],
    }
    state.messages = []
    renderRoom()
    expect(screen.getByText('Chat chỉ đọc')).toBeTruthy()
    expect(localMessages().length).toBeGreaterThan(0)
  })
  it('gộp các bản ghi trùng callId, ưu tiên bản dài nhất', () => {
    state.room = {
      ...state.room,
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z' }],
      recordings: [
        {
          id: 'r-short',
          callId: 'call1',
          durationSeconds: 10,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
        {
          id: 'r-long',
          callId: 'call1',
          durationSeconds: 90,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:05:00Z',
        },
      ],
    }
    renderRoom()
    const ids = localMessages().map((m) => m.id)
    expect(ids).toContain('call-recording-r-long')
    expect(ids).not.toContain('call-recording-r-short')
    expect(ids.filter((id) => id.startsWith('call-recording-')).length).toBe(1)
  })
  it('bản ghi thiếu callId vẫn là các tin nhắn riêng biệt', () => {
    state.room = {
      ...state.room,
      recordings: [
        { id: 'r1', durationSeconds: 10, mime: 'audio/webm', createdAt: '2026-11-27T02:00:00Z' },
        { id: 'r2', durationSeconds: 20, mime: 'audio/webm', createdAt: '2026-11-27T02:05:00Z' },
      ],
    }
    renderRoom()
    const ids = localMessages().map((m) => m.id)
    expect(ids).toContain('call-recording-r1')
    expect(ids).toContain('call-recording-r2')
  })
  it('bản ghi trùng callId và cùng thời lượng vẫn chọn id ổn định', () => {
    state.room = {
      ...state.room,
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z' }],
      recordings: [
        {
          id: 'r-b',
          callId: 'call1',
          durationSeconds: 30,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
        {
          id: 'r-a',
          callId: 'call1',
          durationSeconds: 30,
          mime: 'audio/webm',
          createdAt: '2026-11-27T02:00:00Z',
        },
      ],
    }
    renderRoom()
    const ids = localMessages().map((m) => m.id)
    expect(ids.filter((id) => id.startsWith('call-recording-')).length).toBe(1)
    expect(ids).toContain('call-recording-r-a')
  })
  it('cuộc gọi không có bản ghi xuất hiện như tin nhắn thường, không phải thẻ giao việc', () => {
    state.room = {
      ...state.room,
      calls: [{ id: 'call1', startedAt: '2026-11-27T02:00:00Z', endedAt: '2026-11-27T02:01:00Z' }],
      recordings: [],
    }
    renderRoom()
    const callMessage = localMessages().find((m) => !m.recording)
    expect(callMessage).toBeTruthy()
    expect(callMessage.kind).not.toBe('system')
    expect(callMessage.id).toBe('call-call1')
    expect(callMessage.body).toContain('cuộc gọi')
  })
  it('không sinh tin nhắn cục bộ khi phòng không có cuộc gọi lẫn bản ghi', () => {
    renderRoom()
    expect(localMessages()).toEqual([])
  })
})

describe('phòng phiên — báo cáo qua toast SweetAlert2', () => {
  it('gửi lời mời thành công thì toast success, không còn dòng thông báo trong giao diện', async () => {
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: /Gửi lời mời/ }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/lời mời/i)
    expect(screen.queryByText(/Đã gửi thẻ vào phòng phiên/i)).toBeNull()
  })

  it('gửi lời mời lỗi thì toast error với thông điệp lỗi', async () => {
    apiFetch.mockRejectedValue(new Error('Thân chủ đang offline'))
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: /Gửi lời mời/ }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Thân chủ đang offline/)
  })

  it('kết thúc phiên thành công thì toast success', async () => {
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Kết thúc phiên' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hoàn thành buổi điều trị' }))
    await waitFor(() => expect(notify.success).toHaveBeenCalledTimes(1))
    expect(notify.success.mock.calls[0][0]).toMatch(/hoàn thành/i)
    expect(screen.queryByText(/Đã xác nhận hoàn thành buổi điều trị/i)).toBeNull()
  })

  it('kết thúc phiên lỗi thì toast error, không còn khối báo lỗi tự dựng', async () => {
    state.endError = new Error('Không thể cập nhật phiên')
    renderRoom()
    fireEvent.click(screen.getByRole('button', { name: 'Kết thúc phiên' }))
    fireEvent.click(screen.getByRole('button', { name: 'Xác nhận hoàn thành buổi điều trị' }))
    await waitFor(() => expect(notify.error).toHaveBeenCalledTimes(1))
    expect(notify.error.mock.calls[0][0]).toMatch(/Không thể cập nhật phiên/)
    expect(screen.queryByText(/Không thể cập nhật phiên/)).toBeNull()
  })
})
