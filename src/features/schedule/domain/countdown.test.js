import { describe, expect, it } from 'vitest'

import { countdownTo } from './countdown'

const NOW = new Date(2026, 9, 30, 12, 0, 0).getTime()
const at = (ms) => new Date(NOW + ms)
const MIN = 60_000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe('countdownTo', () => {
  it('trả null khi thiếu hoặc sai ngày', () => {
    expect(countdownTo(null, NOW)).toBeNull()
    expect(countdownTo(undefined, NOW)).toBeNull()
    expect(countdownTo('', NOW)).toBeNull()
    expect(countdownTo('không phải ngày', NOW)).toBeNull()
  })

  it('dưới một giờ thì đếm bằng phút, làm tròn lên', () => {
    expect(countdownTo(at(30 * MIN), NOW)).toEqual({
      started: false,
      value: 30,
      unit: 'phút',
      tone: 'soon',
    })
    expect(countdownTo(at(1000), NOW)).toMatchObject({ value: 1, unit: 'phút' })
  })

  it('sát một giờ không rơi xuống 0 giờ', () => {
    expect(countdownTo(at(59.5 * MIN), NOW)).toMatchObject({ value: 1, unit: 'giờ' })
  })

  it('dưới một ngày thì đếm bằng giờ, làm tròn xuống', () => {
    expect(countdownTo(at(5 * HOUR + 40 * MIN), NOW)).toMatchObject({
      value: 5,
      unit: 'giờ',
      tone: 'soon',
    })
    expect(countdownTo(at(DAY - MIN), NOW)).toMatchObject({ value: 23, unit: 'giờ' })
  })

  it('từ một ngày trở lên thì đếm bằng ngày', () => {
    expect(countdownTo(at(DAY), NOW)).toEqual({
      started: false,
      value: 1,
      unit: 'ngày',
      tone: 'later',
    })
    expect(countdownTo(at(50 * HOUR), NOW)).toMatchObject({ value: 2, unit: 'ngày' })
  })

  it('đã đến hoặc qua giờ thì báo đã bắt đầu', () => {
    expect(countdownTo(at(0), NOW)).toMatchObject({ started: true, value: 0 })
    expect(countdownTo(at(-5 * MIN), NOW)).toMatchObject({ started: true })
  })

  it('chấp nhận chuỗi ISO từ BE', () => {
    expect(countdownTo(new Date(NOW + 3 * HOUR).toISOString(), NOW)).toMatchObject({
      value: 3,
      unit: 'giờ',
    })
  })
})
