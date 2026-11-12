import { describe, expect, it } from 'vitest'

import { zeroFillDays } from './auditDays'

describe('zeroFillDays', () => {
  it('trả về đúng số ngày liên tục kể cả ngày không có dữ liệu', () => {
    const rows = zeroFillDays([{ date: '2026-11-12', count: 5 }], '2026-10-14T00:00:00.000Z', 30)
    expect(rows).toHaveLength(30)
    expect(rows[0]).toEqual({ date: '2026-10-14', count: 0 })
    expect(rows[29]).toEqual({ date: '2026-11-12', count: 5 })
  })

  it('giữ nguyên số đếm của ngày có dữ liệu và đặt 0 cho ngày không có', () => {
    const rows = zeroFillDays(
      [
        { date: '2026-11-06', count: 32 },
        { date: '2026-11-12', count: 442 },
      ],
      '2026-10-14T00:00:00.000Z',
      30,
    )
    expect(rows.find((r) => r.date === '2026-11-06')?.count).toBe(32)
    expect(rows.find((r) => r.date === '2026-11-12')?.count).toBe(442)
    expect(rows.find((r) => r.date === '2026-11-07')?.count).toBe(0)
    expect(rows.every((r, i) => i === 0 || r.date > rows[i - 1].date)).toBe(true)
  })

  it('bỏ qua ngày nằm ngoài cửa sổ', () => {
    const rows = zeroFillDays(
      [
        { date: '2026-09-01', count: 99 },
        { date: '2026-11-12', count: 7 },
      ],
      '2026-10-14T00:00:00.000Z',
      30,
    )
    expect(rows).toHaveLength(30)
    expect(rows.some((r) => r.date === '2026-09-01')).toBe(false)
    expect(rows.find((r) => r.date === '2026-11-12')?.count).toBe(7)
  })

  it('trả mảng rỗng khi không có dữ liệu và không có mốc thời gian', () => {
    expect(zeroFillDays([], undefined, 30)).toEqual([])
    expect(zeroFillDays(undefined, undefined, 30)).toEqual([])
  })

  it('cộng dồn nhiều bản ghi trong cùng một ngày', () => {
    const rows = zeroFillDays(
      [
        { date: '2026-11-12', count: 2 },
        { date: '2026-11-12', count: 3 },
      ],
      '2026-10-14T00:00:00.000Z',
      30,
    )
    expect(rows.find((r) => r.date === '2026-11-12')?.count).toBe(5)
  })
})
