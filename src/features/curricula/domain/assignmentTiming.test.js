import { describe, expect, it } from 'vitest'

import { describeAssignmentTiming, describeRelativeTime } from './assignmentTiming'

/**
 * Test cho nhãn thời gian giao bài.
 *
 * Mốc "bây giờ" luôn truyền vào để test tất định — không phụ thuộc đồng hồ máy.
 */

const NOW = new Date('2026-12-12T10:00:00.000Z').getTime()
const minutesAgo = (minutes) => new Date(NOW - minutes * 60_000).toISOString()

describe('describeRelativeTime', () => {
  it('mô tả mốc vừa xảy ra theo giây/phút/giờ/ngày', () => {
    expect(describeRelativeTime(minutesAgo(0.25), NOW)).toBe('15 giây trước')
    expect(describeRelativeTime(minutesAgo(5), NOW)).toBe('5 phút trước')
    expect(describeRelativeTime(minutesAgo(180), NOW)).toBe('3 giờ trước')
    expect(describeRelativeTime(minutesAgo(60 * 24 * 3), NOW)).toBe('3 ngày trước')
    expect(describeRelativeTime(minutesAgo(60 * 24 * 65), NOW)).toBe('2 tháng trước')
  })

  it('trả chuỗi rỗng khi không có mốc hợp lệ', () => {
    expect(describeRelativeTime(null, NOW)).toBe('')
    expect(describeRelativeTime('', NOW)).toBe('')
    expect(describeRelativeTime('không phải ngày', NOW)).toBe('')
  })

  it('mốc ở tương lai (lệch đồng hồ) đọc là "vừa xong" thay vì số âm', () => {
    expect(describeRelativeTime(minutesAgo(-10), NOW)).toBe('vừa xong')
  })
})

describe('describeAssignmentTiming', () => {
  it('bài vừa giao: có nhãn tương đối và cờ mới giao', () => {
    const timing = describeAssignmentTiming(
      { createdAt: minutesAgo(30), updatedAt: minutesAgo(30) },
      NOW,
    )
    expect(timing.assignedRelative).toBe('30 phút trước')
    expect(timing.isNew).toBe(true)
    // Tạo bài cũng set `updatedAt` → không được hiện "Sửa".
    expect(timing.updatedAt).toBeNull()
  })

  it('bài giao quá 24 giờ không còn là "mới giao"', () => {
    const timing = describeAssignmentTiming(
      { createdAt: minutesAgo(60 * 25), updatedAt: minutesAgo(60 * 25) },
      NOW,
    )
    expect(timing.isNew).toBe(false)
    expect(timing.assignedRelative).toBe('1 ngày trước')
  })

  it('bài đã sửa sau khi giao: hiện mốc sửa riêng', () => {
    const timing = describeAssignmentTiming(
      { createdAt: minutesAgo(60 * 48), updatedAt: minutesAgo(60 * 2) },
      NOW,
    )
    expect(timing.assignedRelative).toBe('2 ngày trước')
    expect(timing.updatedRelative).toBe('2 giờ trước')
    expect(timing.updatedAt).not.toBeNull()
  })

  it('chênh lệch dưới 1 phút không tính là đã sửa', () => {
    const timing = describeAssignmentTiming(
      { createdAt: minutesAgo(10), updatedAt: minutesAgo(9.7) },
      NOW,
    )
    expect(timing.updatedAt).toBeNull()
  })

  it('bài thiếu mốc thời gian không làm sập giao diện', () => {
    const timing = describeAssignmentTiming({}, NOW)
    expect(timing.assignedAt).toBeNull()
    expect(timing.assignedRelative).toBe('')
    expect(timing.isNew).toBe(false)
  })
})
