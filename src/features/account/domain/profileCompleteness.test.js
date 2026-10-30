import { describe, expect, it } from 'vitest'

import { profileCompleteness } from './profileCompleteness'

describe('profileCompleteness', () => {
  it('hồ sơ trống hoặc null thì 0% và thiếu cả năm trường', () => {
    for (const input of [null, undefined, {}]) {
      const out = profileCompleteness(input)
      expect(out).toMatchObject({ filled: 0, total: 5, percent: 0 })
      expect(out.missing).toHaveLength(5)
    }
  })

  it('đủ cả năm trường thì 100% và không thiếu gì', () => {
    const out = profileCompleteness({
      fullName: 'Nguyễn An',
      phone: '0901234567',
      age: 28,
      gender: 'female',
      occupation: 'Kế toán',
    })
    expect(out).toEqual({ filled: 5, total: 5, percent: 100, missing: [] })
  })

  it('chuỗi chỉ có khoảng trắng coi như chưa điền', () => {
    const out = profileCompleteness({ fullName: 'An', phone: '   ', occupation: '' })
    expect(out.filled).toBe(1)
    expect(out.missing).toEqual(['Số điện thoại', 'Tuổi', 'Giới tính', 'Nghề nghiệp'])
  })

  it('tuổi bằng 0 vẫn tính là đã điền, NaN thì không', () => {
    expect(profileCompleteness({ age: 0 }).filled).toBe(1)
    expect(profileCompleteness({ age: Number.NaN }).filled).toBe(0)
  })

  it('làm tròn phần trăm', () => {
    expect(profileCompleteness({ fullName: 'A', phone: '1', age: 3 }).percent).toBe(60)
    expect(profileCompleteness({ fullName: 'A' }).percent).toBe(20)
  })
})
