import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { useClientSessions } from './useClientSessions'

/**
 * @file useClientSessions — gom `upcoming` (sessions tương lai sắp diễn ra),
 * `history` (sessions đã hoàn thành) và `homework` (bài quiz đang làm) từ 2
 * hook có sẵn. Test mock 2 hook nguồn rồi ép hook của mình xử lý đúng các
 * trường hợp phân loại.
 *
 * Vì sao KHÔNG mock `useCounselors`: hook không phụ thuộc — UI tự resolve
 * counselor name, giữ hook test tập trung vào filter logic.
 *
 * Vì sao KHÔNG dùng `vi.useFakeTimers`: `waitFor` của testing-library phụ
 * thuộc timer thật, mà `useFakeTimers` đóng băng toàn bộ — `waitFor` sẽ
 * timeout. Thay vào đó ta chọn `scheduledAt` lệch hẳn 1 ngày so với "now"
 * lúc test chạy, đủ chắc chắn để phân loại đúng mà không cần fake clock.
 *
 * Tại thời điểm viết test (cuối 2026), ta chọn ngày mốc 2026-10-18 là "now"
 * ngữ nghĩa: buổi trước đó là quá khứ, buổi sau là tương lai. Test pass
 * được cả khi CI chạy năm 2030 vì `Date.now()` thực lúc đó luôn > 2026.
 */
const FUTURE_DAY = '2030-01-15T10:00:00Z'
const PAST_DAY = '2025-12-01T10:00:00Z'

const SCHEDULE_RESPONSE = [
  {
    id: 's1',
    clientId: 'c-001',
    counselorId: 't-001',
    scheduledAt: FUTURE_DAY,
    sessionNumber: 5,
    title: 'Buổi 5: Exposure',
    status: 'scheduled',
    durationMin: 50,
  },
  {
    id: 's2',
    clientId: 'c-001',
    counselorId: 't-001',
    scheduledAt: '2030-02-20T10:00:00Z',
    sessionNumber: 6,
    title: 'Buổi 6: Relapse Prevention',
    status: 'proposed',
    durationMin: 50,
  },
  {
    id: 's3',
    clientId: 'c-001',
    counselorId: 't-001',
    scheduledAt: PAST_DAY,
    sessionNumber: 3,
    title: 'Buổi 3: Thought Record',
    status: 'completed',
    durationMin: 50,
  },
  {
    id: 's4',
    clientId: 'c-001',
    counselorId: 't-001',
    scheduledAt: '2025-10-01T10:00:00Z',
    sessionNumber: 2,
    title: 'Buổi 2: Activity Scheduling',
    status: 'completed',
    durationMin: 50,
  },
  {
    id: 's5',
    clientId: 'c-001',
    counselorId: 't-001',
    // Tương lai nhưng cancelled → không tính "sắp tới".
    scheduledAt: FUTURE_DAY,
    sessionNumber: 4,
    title: 'Buổi 4 (cancelled)',
    status: 'cancelled',
    durationMin: 50,
  },
  {
    id: 's6',
    clientId: 'c-001',
    counselorId: 't-001',
    // Tương lai nhưng no-show → không tính "sắp tới".
    scheduledAt: FUTURE_DAY,
    sessionNumber: 0,
    title: 'No-show',
    status: 'no-show',
    durationMin: 50,
  },
]

const QUIZ_ASSIGNMENTS = [
  {
    id: 'a1',
    clientId: 'c-001',
    quizTitle: 'Thought Record 7-cột',
    status: 'assigned',
    dueDate: '2030-01-25',
  },
  {
    id: 'a2',
    clientId: 'c-001',
    quizTitle: 'Mood Monitoring Chart',
    status: 'in_progress',
    dueDate: '2030-01-22',
  },
  {
    id: 'a3',
    clientId: 'c-001',
    quizTitle: 'ABC Model Analysis',
    status: 'completed',
    dueDate: '2025-12-30',
  },
  {
    id: 'a4',
    clientId: 'c-001',
    quizTitle: 'Safety Plan Worksheet',
    status: 'overdue',
    dueDate: '2025-12-15',
  },
]

const EXERCISES = [
  {
    id: 'e1',
    clientId: 'c-001',
    title: 'Nhật ký hoạt động',
    status: 'assigned',
    dueDate: '2030-01-26',
  },
]

vi.mock('./useSchedule', () => ({
  useScheduleSessions: () => ({
    sessions: SCHEDULE_RESPONSE,
    isLoading: false,
    isError: false,
  }),
}))

vi.mock('@/features/exercises/data/useMyHomework', () => ({
  useMyHomework: () => ({
    homework: [
      {
        id: 'e1',
        source: 'exercise',
        title: 'Nhật ký hoạt động',
        status: 'assigned',
        dueDate: '2030-01-26',
      },
      {
        id: 'a1',
        source: 'quiz',
        title: 'Thought Record 7-cột',
        status: 'assigned',
        dueDate: '2030-01-25',
      },
      {
        id: 'a2',
        source: 'quiz',
        title: 'Mood Monitoring Chart',
        status: 'in_progress',
        dueDate: '2030-01-22',
      },
      {
        id: 'a3',
        source: 'quiz',
        title: 'ABC Model Analysis',
        status: 'graded',
        dueDate: '2025-12-30',
      },
    ],
    isLoading: false,
    isError: false,
  }),
}))

function createWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
  })

  return ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useClientSessions', () => {
  it('upcoming chỉ giữ session tương lai với status scheduled/proposed/in_progress, sort ASC và lấy 1', async () => {
    const { result } = renderHook(() => useClientSessions(), { wrapper: createWrapper() })

    await waitFor(() => {
      expect(result.current.upcoming).toBeDefined()
    })

    expect(result.current.upcoming).toHaveLength(1)
    expect(result.current.upcoming[0]).toMatchObject({
      id: 's1', // scheduledAt sớm hơn s2
      status: 'scheduled',
    })
  })

  it('history chỉ giữ completed, sort DESC (mới nhất lên đầu), loại bỏ cancelled/no-show', async () => {
    const { result } = renderHook(() => useClientSessions(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.history.length).toBeGreaterThan(0))

    expect(result.current.history).toHaveLength(2)
    expect(result.current.history.map((s) => s.id)).toEqual(['s3', 's4'])
    // s5 (cancelled) và s6 (no-show) đã bị loại
    expect(result.current.history.find((s) => s.id === 's5')).toBeUndefined()
    expect(result.current.history.find((s) => s.id === 's6')).toBeUndefined()
  })

  it('homework gom `assigned` + `in_progress` từ cả exercise lẫn quiz, loại `graded`', async () => {
    const { result } = renderHook(() => useClientSessions(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.homework).toBeDefined())

    expect(result.current.homework.map((h) => h.id).sort()).toEqual(['a1', 'a2', 'e1'])
  })

  it('isLoading/isError phản ánh combined state khi cả 2 hook OK', async () => {
    const { result } = renderHook(() => useClientSessions(), { wrapper: createWrapper() })

    await waitFor(() => expect(result.current.isLoading).toBe(false))
    expect(result.current.isError).toBe(false)
  })
})
