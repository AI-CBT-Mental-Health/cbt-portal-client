import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { NotificationActivitySection } from './NotificationActivitySection'

/**
 * Test cho section "Hoạt động gần đây".
 *
 * Trọng tâm: lịch sử thông báo phải được tải THEO TRANG từ BE
 * (`page`/`limit` + `total`), không tải cả bảng rồi cắt ở FE như trước
 * (`logs.slice(0, 20)`).
 */

const getNotificationLogs = vi.fn()

vi.mock('@/features/notification-preferences/data/notificationApi', () => ({
  getNotificationLogs: (...args) => getNotificationLogs(...args),
}))

/** Nhãn của event `exercise_assigned` trong `notificationLabels`. */
const ROW_TITLE = /Bạn có bài tập mới từ tham vấn viên/

function makeLogs(count, offset = 0) {
  return Array.from({ length: count }, (_, i) => ({
    id: `nl-${offset + i}`,
    eventType: 'exercise_assigned',
    channel: 'email',
    status: 'sent',
    createdAt: '2026-12-12T10:00:00.000Z',
  }))
}

beforeEach(() => {
  vi.clearAllMocks()
  // Radix Select gọi `scrollIntoView` khi mở danh sách — jsdom không có.
  Element.prototype.scrollIntoView = vi.fn()
  getNotificationLogs.mockResolvedValue({ logs: makeLogs(20), total: 137, page: 1, limit: 20 })
})

describe('NotificationActivitySection — phân trang server', () => {
  it('gọi API với page 1 và limit mặc định 20', async () => {
    render(<NotificationActivitySection />)

    await screen.findAllByText(ROW_TITLE)
    expect(getNotificationLogs).toHaveBeenCalledWith({ page: 1, limit: 20 })
  })

  it('hiện tổng số bản ghi lấy từ BE, không phải số dòng đang render', async () => {
    render(<NotificationActivitySection />)

    // 137 bản ghi / 20 mục mỗi trang = 7 trang, trong khi chỉ render 20 dòng.
    expect(await screen.findByText(/137 mục/)).toBeInTheDocument()
    expect(screen.getByText(/Trang 1 \/ 7/)).toBeInTheDocument()
    expect((await screen.findAllByText(ROW_TITLE)).length).toBeLessThanOrEqual(20)
  })

  it('đổi trang thì gọi lại API với page mới', async () => {
    render(<NotificationActivitySection />)
    await waitFor(() => expect(getNotificationLogs).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('button', { name: 'Trang 2' }))

    await waitFor(() =>
      expect(getNotificationLogs).toHaveBeenLastCalledWith({ page: 2, limit: 20 }),
    )
  })

  it('đổi cỡ trang thì quay về trang 1 với limit mới', async () => {
    render(<NotificationActivitySection />)
    await waitFor(() => expect(getNotificationLogs).toHaveBeenCalledTimes(1))

    fireEvent.click(screen.getByRole('combobox', { name: 'Số mục mỗi trang' }))
    fireEvent.click(await screen.findByRole('option', { name: '50 mục / trang' }))

    await waitFor(() =>
      expect(getNotificationLogs).toHaveBeenLastCalledWith({ page: 1, limit: 50 }),
    )
  })

  it('không có bản ghi nào thì hiện trạng thái rỗng và không có phân trang', async () => {
    getNotificationLogs.mockResolvedValueOnce({ logs: [], total: 0, page: 1, limit: 20 })
    render(<NotificationActivitySection />)

    expect(await screen.findByText(/Chưa có thông báo nào/i)).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Phân trang danh sách' })).toBeNull()
  })

  it('lỗi tải thì hiện thông báo kèm nút thử lại và gọi lại API', async () => {
    getNotificationLogs.mockRejectedValueOnce(new Error('Máy chủ không phản hồi'))
    render(<NotificationActivitySection />)

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Máy chủ không phản hồi')

    fireEvent.click(screen.getByRole('button', { name: /Thử tải lại/i }))
    await waitFor(() => expect(getNotificationLogs).toHaveBeenCalledTimes(2))
  })
})
