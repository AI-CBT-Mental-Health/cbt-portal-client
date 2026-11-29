/**
 * @file visibleSessions.test.js — phạm vi lọc session theo view của lịch.
 *
 * Regression cho bug "Tuần trống / Tháng có data": mốc lọc cũ lấy từ giữa
 * tuần và giữ giờ hiện tại, nên 2 ngày đầu tuần (T2, T3) không bao giờ vào
 * filter và buổi sáng của ngày cuối tuần bị loại.
 */

import { describe, expect, it } from 'vitest'

import { viewRange, visibleSessions } from '@/features/schedule/domain/visibleSessions'

/** Buổi hẹn tại giờ cụ thể trong ngày (giờ địa phương). */
const at = (y, m, d, hh = 9, mm = 0) => new Date(y, m - 1, d, hh, mm).toISOString()

describe('viewRange — phạm vi theo view', () => {
  it('week: đúng 7 ngày, bắt đầu từ thứ Hai', () => {
    // 12/11/2026 là thứ Năm.
    const { start, end } = viewRange(new Date(2026, 10, 12), 'week')
    expect(start.getDay()).toBe(1) // thứ Hai
    expect(start.getDate()).toBe(9)
    expect(end.getDate()).toBe(16)
  })

  it('mọi mốc đều truncate về 00:00', () => {
    const noon = new Date(2026, 10, 12, 18, 20)
    for (const view of ['week', 'day', 'month', 'list']) {
      const { start, end } = viewRange(noon, view)
      expect(start.getHours()).toBe(0)
      expect(end.getHours()).toBe(0)
    }
  })

  it('day: đúng 1 ngày', () => {
    const { start, end } = viewRange(new Date(2026, 10, 12, 18, 20), 'day')
    expect(start.getDate()).toBe(12)
    expect(end.getDate()).toBe(13)
  })

  it('month: rộng hơn tuần, phủ cả đầu và cuối tháng', () => {
    const { start, end } = viewRange(new Date(2026, 10, 12), 'month')
    expect(start).toEqual(new Date(2026, 9, 26))
    expect(end).toEqual(new Date(2026, 11, 7))
  })
})

describe('visibleSessions — không mất dữ liệu ở đầu/cuối tuần', () => {
  const thu = new Date(2026, 10, 12, 18, 20) // 12/11/2026 — thứ Năm

  it('giữ buổi ở THỨ HAI đầu tuần (trước đây bị loại)', () => {
    const sessions = [{ id: 'a', scheduledAt: at(2026, 11, 9) }] // 9/11 — thứ Hai
    expect(visibleSessions(sessions, thu, 'week')).toHaveLength(1)
  })

  it('giữ buổi ở CHỦ NHẬT cuối tuần (trước đây bị loại)', () => {
    const sessions = [{ id: 'b', scheduledAt: at(2026, 11, 15, 9) }] // 15/11 — CN 09:00
    expect(visibleSessions(sessions, thu, 'week')).toHaveLength(1)
  })

  it('giữ buổi 09:00 ở ngày có giờ hiện tại muộn hơn (trước đây bị loại)', () => {
    const sessions = [{ id: 'c', scheduledAt: at(2026, 11, 15, 9) }]
    expect(visibleSessions(sessions, thu, 'week')).toHaveLength(1)
  })

  it('loại buổi nằm ngoài tuần đang xem', () => {
    const sessions = [
      { id: 'before', scheduledAt: at(2026, 11, 8, 9) }, // 8/11 — thứ Hai tuần trước
      { id: 'after', scheduledAt: at(2026, 11, 16, 9) }, // 16/11 — thứ Hai tuần sau
    ]
    expect(visibleSessions(sessions, thu, 'week')).toHaveLength(0)
  })

  it('view Tháng vẫn thấy cả hai ngày 9 và 11 (như báo cáo)', () => {
    const sessions = [
      { id: 'd9', scheduledAt: at(2026, 11, 9) },
      { id: 'd11', scheduledAt: at(2026, 11, 11) },
    ]
    expect(visibleSessions(sessions, thu, 'month')).toHaveLength(2)
  })

  it('view Ngày chỉ giữ đúng ngày đang xem', () => {
    const sessions = [
      { id: 'd11', scheduledAt: at(2026, 11, 11) },
      { id: 'd12', scheduledAt: at(2026, 11, 12) },
    ]
    const list = visibleSessions(sessions, thu, 'day')
    expect(list).toHaveLength(1)
    expect(list[0].id).toBe('d12')
  })

  it('mốc end là exclusive — không trùng sang view kế tiếp', () => {
    // 16/11 00:00 là đầu tuần sau → không thuộc tuần 9–15/11.
    const sessions = [{ id: 'edge', scheduledAt: at(2026, 11, 16, 0, 0) }]
    expect(visibleSessions(sessions, thu, 'week')).toHaveLength(0)
  })

  it('danh sách rỗng hoặc thiếu tham số không ném lỗi', () => {
    expect(visibleSessions([], thu, 'week')).toEqual([])
    expect(visibleSessions(undefined, thu, 'week')).toEqual([])
  })
})
