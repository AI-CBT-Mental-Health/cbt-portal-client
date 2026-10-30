import { describe, expect, it } from 'vitest'

import { MAX_HOTLINES, sortHotlines, toTelHref } from './safetyPlan'

const h = (id, phone, type = 'psychological') => ({ id, phone, type, name: id })

describe('sortHotlines', () => {
  it('đưa cấp cứu 115 rồi khủng hoảng 111 lên đầu', () => {
    const out = sortHotlines([
      h('clinic', '0901', 'facility'),
      h('crisis-111', '111', 'crisis'),
      h('er-115', '115', 'emergency'),
    ])
    expect(out.map((x) => x.id)).toEqual(['er-115', 'crisis-111', 'clinic'])
  })

  it('cắt còn tối đa MAX_HOTLINES nhưng giữ 115 và 111 dù nằm cuối danh sách', () => {
    const many = Array.from({ length: 10 }, (_, i) => h(`x${i}`, `09${i}`, 'facility'))
    const out = sortHotlines([...many, h('er', '115', 'emergency'), h('c', '111')])
    expect(out).toHaveLength(MAX_HOTLINES)
    expect(out.slice(0, 2).map((x) => x.phone)).toEqual(['115', '111'])
  })

  it('không làm thay đổi mảng đầu vào', () => {
    const input = [h('b', '2', 'text'), h('a', '115', 'emergency')]
    sortHotlines(input)
    expect(input.map((x) => x.id)).toEqual(['b', 'a'])
  })

  it('đầu vào rỗng hoặc undefined thì trả mảng rỗng', () => {
    expect(sortHotlines([])).toEqual([])
    expect(sortHotlines(undefined)).toEqual([])
  })
})

describe('toTelHref', () => {
  it('bỏ khoảng trắng, chấm và gạch nối', () => {
    expect(toTelHref('1800 599 920')).toBe('tel:1800599920')
    expect(toTelHref('028.3822-0000')).toBe('tel:02838220000')
  })

  it('giữ dấu + đầu số quốc tế', () => {
    expect(toTelHref('+84 28 3822 0000')).toBe('tel:+842838220000')
  })

  it('không có chữ số thì trả chuỗi rỗng để không render link rác', () => {
    expect(toTelHref('')).toBe('')
    expect(toTelHref(null)).toBe('')
    expect(toTelHref(undefined)).toBe('')
    expect(toTelHref('liên hệ sau')).toBe('')
  })

  it('không để lọt ký tự ngoài chữ số vào href', () => {
    expect(toTelHref('115"><script>')).toBe('tel:115')
  })
})
