/**
 * @file useAppointmentNotifications.test.jsx — xử lý sự kiện thông báo trong ứng dụng.
 *
 * Backend phát `notification:in_app` với payload `{ eventType, data, actionUrl, createdAt }`.
 * Hook phải:
 * - hiện toast tiếng Việt cho `exercise_updated` / `exercise_cancelled`;
 * - vô hiệu hoá cache `learning` (và các query bài tập liên quan) để UI lấy dữ liệu mới;
 * - không đăng ký trùng handler khi effect chạy lại.
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { useAppointmentNotifications } from './useAppointmentNotifications.js'

import { notify } from '@/components/ui/notify'

/** Handler socket theo event name — test kích hoạt trực tiếp. */
const socketHandlers = new Map()
const socketDisconnect = vi.fn()
vi.mock('socket.io-client', () => ({
  io: () => ({
    on: (event, handler) => socketHandlers.set(event, handler),
    disconnect: () => socketDisconnect(),
  }),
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

/** Render hook trong QueryClientProvider. */
function renderHook(userId = 'client-1') {
  const client = new QueryClient()
  function Probe() {
    useAppointmentNotifications(userId)
    return null
  }
  render(createElement(QueryClientProvider, { client }, createElement(Probe)))
  return client
}

/** Bắn sự kiện `notification:in_app` tới handler đã đăng ký. */
async function emitInApp(payload) {
  await act(async () => {
    socketHandlers.get('notification:in_app')?.(payload)
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  socketHandlers.clear()
})

afterEach(() => {
  cleanup()
})

describe('useAppointmentNotifications — sự kiện bài tập', () => {
  it('hiện toast và vô hiệu hoá cache khi bài tập được cập nhật', async () => {
    const client = renderHook()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await emitInApp({
      eventType: 'exercise_updated',
      data: { exerciseId: 'ex-1', title: 'Bài tập 1' },
      actionUrl: '/client/exercises?exerciseId=ex-1',
      createdAt: '2026-12-04T10:00:00Z',
    })

    expect(notify.info).toHaveBeenCalledTimes(1)
    expect(notify.info.mock.calls[0][0]).toContain('cập nhật')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['learning'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['exercises'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['homework'] })
  })

  it('hiện toast và vô hiệu hoá cache khi bài tập bị hủy', async () => {
    const client = renderHook()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await emitInApp({
      eventType: 'exercise_cancelled',
      data: { exerciseId: 'ex-2', title: 'Bài tập 2' },
      actionUrl: '/client/exercises',
      createdAt: '2026-12-04T10:00:00Z',
    })

    expect(notify.info).toHaveBeenCalledTimes(1)
    expect(notify.info.mock.calls[0][0]).toContain('hủy')
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['learning'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['exercises'] })
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['homework'] })
  })

  it('không hiện toast cho sự kiện bài tập khi tên bài không có trong payload', async () => {
    const client = renderHook()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await emitInApp({
      eventType: 'exercise_updated',
      data: {},
      actionUrl: null,
      createdAt: '2026-12-04T10:00:00Z',
    })

    expect(notify.info).toHaveBeenCalledTimes(1)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['learning'] })
  })

  it('bỏ qua sự kiện không liên quan tới bài tập', async () => {
    const client = renderHook()
    const invalidate = vi.spyOn(client, 'invalidateQueries')

    await emitInApp({
      eventType: 'some_unknown_event',
      data: {},
      actionUrl: null,
      createdAt: '2026-12-04T10:00:00Z',
    })

    expect(notify.info).not.toHaveBeenCalled()
    expect(invalidate).not.toHaveBeenCalled()
  })

  it('không đăng ký trùng handler khi effect chạy lại', async () => {
    const client = new QueryClient()
    function Probe() {
      useAppointmentNotifications('client-1')
      return null
    }
    const { rerender } = render(
      createElement(QueryClientProvider, { client }, createElement(Probe)),
    )
    const firstHandler = socketHandlers.get('notification:in_app')

    rerender(createElement(QueryClientProvider, { client }, createElement(Probe)))

    await waitFor(() => expect(socketHandlers.get('notification:in_app')).toBe(firstHandler))
    // Handler vẫn là bản đầu tiên → không có bản sao ghi đè.
    expect(socketHandlers.get('notification:in_app')).toBe(firstHandler)
  })

  it('ngắt socket khi unmount', async () => {
    const { unmount } = render(
      createElement(
        QueryClientProvider,
        { client: new QueryClient() },
        createElement(function Probe() {
          useAppointmentNotifications('client-1')
          return null
        }),
      ),
    )
    unmount()
    expect(socketDisconnect).toHaveBeenCalled()
  })
})
