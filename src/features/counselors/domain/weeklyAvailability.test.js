import { describe, expect, it } from 'vitest'

import {
  SLOT_DURATION_MIN,
  addSlot,
  describeSlot,
  moveSlot,
  normalizeAvailability,
  removeSlotById,
  slotId,
  slotsForWeek,
} from './weeklyAvailability'

describe('normalizeAvailability', () => {
  it('trả mảng rỗng với dữ liệu không phải mảng', () => {
    expect(normalizeAvailability(null)).toEqual([])
    expect(normalizeAvailability(undefined)).toEqual([])
    expect(normalizeAvailability('04:00')).toEqual([])
  })

  it('bỏ slot hỏng thay vì ném lỗi', () => {
    expect(
      normalizeAvailability([
        null,
        'x',
        { weekday: 9, startMinute: 540 },
        { weekday: 2, startMinute: -1 },
        { weekday: 2, startMinute: 540, durationMin: 1 },
      ]),
    ).toEqual([])
  })

  it('mặc định thời lượng và sắp xếp theo thứ rồi giờ', () => {
    expect(
      normalizeAvailability([
        { weekday: 4, startMinute: 600 },
        { weekday: 2, startMinute: 900 },
        { weekday: 2, startMinute: 540 },
      ]),
    ).toEqual([
      { weekday: 2, startMinute: 540, durationMin: SLOT_DURATION_MIN },
      { weekday: 2, startMinute: 900, durationMin: SLOT_DURATION_MIN },
      { weekday: 4, startMinute: 600, durationMin: SLOT_DURATION_MIN },
    ])
  })

  it('gộp slot trùng thứ + giờ', () => {
    const slots = normalizeAvailability([
      { weekday: 3, startMinute: 480, durationMin: 50 },
      { weekday: 3, startMinute: 480, durationMin: 90 },
    ])
    expect(slots).toEqual([{ weekday: 3, startMinute: 480, durationMin: 50 }])
  })
})

describe('slotId / describeSlot', () => {
  it('id ổn định theo thứ và giờ', () => {
    expect(slotId({ weekday: 2, startMinute: 570 })).toBe('availability-2-570')
  })

  it('mô tả slot bằng tiếng Việt có 0 đệm giờ', () => {
    expect(describeSlot({ weekday: 2, startMinute: 570 })).toBe('Thứ 3 · 09:30')
    expect(describeSlot({ weekday: 0, startMinute: 480 })).toBe('Chủ nhật · 08:00')
  })
})

describe('addSlot', () => {
  it('thêm slot mới theo thứ + giờ, không sửa mảng gốc', () => {
    const original = []
    const next = addSlot(original, 1, 9)

    expect(original).toEqual([])
    expect(next).toEqual([{ weekday: 1, startMinute: 540, durationMin: SLOT_DURATION_MIN }])
  })

  it('bỏ qua khi slot đã tồn tại', () => {
    const slots = addSlot([], 1, 9)
    expect(addSlot(slots, 1, 9)).toEqual(slots)
  })
})

describe('removeSlotById', () => {
  it('xoá đúng slot theo id và giữ slot khác', () => {
    const slots = addSlot(addSlot([], 1, 9), 1, 10)
    expect(removeSlotById(slots, 'availability-1-540')).toEqual([
      { weekday: 1, startMinute: 600, durationMin: SLOT_DURATION_MIN },
    ])
  })

  it('trả nguyên tập slot khi id không tồn tại', () => {
    const slots = addSlot([], 1, 9)
    expect(removeSlotById(slots, 'availability-5-900')).toEqual(slots)
  })
})

describe('moveSlot', () => {
  it('dời slot sang thứ/giờ mới', () => {
    const slots = addSlot([], 1, 9)
    expect(moveSlot(slots, 'availability-1-540', 3, 14)).toEqual([
      { weekday: 3, startMinute: 840, durationMin: SLOT_DURATION_MIN },
    ])
  })

  it('không dời khi đích đã có slot khác', () => {
    const slots = addSlot(addSlot([], 1, 9), 3, 14)
    expect(moveSlot(slots, 'availability-1-540', 3, 14)).toEqual(slots)
  })

  it('không làm gì khi id không tồn tại', () => {
    const slots = addSlot([], 1, 9)
    expect(moveSlot(slots, 'availability-9-0', 3, 14)).toEqual(slots)
  })
})

describe('slotsForWeek', () => {
  it('trải mẫu tuần ra đúng ngày của tuần đang xem', () => {
    // Thứ 2 09:00 và Thứ 4 14:30; tuần chứa 2026-12-16 (Thứ 4).
    const anchor = new Date('2026-12-16T10:00:00')
    const sessions = slotsForWeek(
      [
        { weekday: 1, startMinute: 540, durationMin: 50 },
        { weekday: 3, startMinute: 870, durationMin: 50 },
      ],
      anchor,
    )

    expect(sessions).toHaveLength(2)
    expect(new Date(sessions[0].scheduledAt).toDateString()).toBe(
      new Date('2026-12-14T09:00:00').toDateString(),
    )
    expect(new Date(sessions[1].scheduledAt).toDateString()).toBe(
      new Date('2026-12-16T14:30:00').toDateString(),
    )
    expect(sessions.every((session) => session.duration === 50)).toBe(true)
    expect(new Set(sessions.map((session) => session.id)).size).toBe(2)
  })

  it('tuần sau dời ngày nhưng giữ nguyên giờ mở', () => {
    const slot = [{ weekday: 5, startMinute: 900, durationMin: 50 }]
    const thisWeek = slotsForWeek(slot, new Date('2026-12-16T10:00:00'))
    const nextWeek = slotsForWeek(slot, new Date('2026-12-23T10:00:00'))

    const thisDate = new Date(thisWeek[0].scheduledAt)
    const nextDate = new Date(nextWeek[0].scheduledAt)

    expect(nextDate.getDate() - thisDate.getDate()).toBe(7)
    expect(nextDate.getHours()).toBe(thisDate.getHours())
    expect(nextDate.getMinutes()).toBe(thisDate.getMinutes())
  })
})
