import { describe, expect, it } from 'vitest'

import { SEVERITY, clientSeverity, needsSafetyWatch, normalizeSeverity } from './severity'

/**
 * Regression test cho bug "gạch ngang vs gạch dưới".
 *
 * `severity` trong dữ liệu có thể viết bằng gạch ngang
 * (`"moderately-severe"`) trong khi code so sánh bằng gạch dưới
 * (`"moderately_severe"`). Trước khi có module này, mọi phép so sánh
 * `=== 'moderately_severe'` với dữ liệu JSON trả `false` → bệnh nhân mức
 * vừa–nặng không bao giờ hiện cảnh báo an toàn. 2 dạng phải cho ra CÙNG kết quả.
 */
describe('normalizeSeverity', () => {
  it('chuẩn hoá gạch ngang sang gạch dưới', () => {
    expect(normalizeSeverity('moderately-severe')).toBe(SEVERITY.MODERATELY_SEVERE)
  })

  it('giữ nguyên gạch dưới', () => {
    expect(normalizeSeverity('moderately_severe')).toBe(SEVERITY.MODERATELY_SEVERE)
  })

  it('chấp nhận khoảng trắng và hoa/thường', () => {
    expect(normalizeSeverity('  MODERATELY-SEVERE ')).toBe(SEVERITY.MODERATELY_SEVERE)
  })

  it('hiểu các mức còn lại', () => {
    expect(normalizeSeverity('none')).toBe(SEVERITY.NONE)
    expect(normalizeSeverity('mild')).toBe(SEVERITY.MILD)
    expect(normalizeSeverity('moderate')).toBe(SEVERITY.MODERATE)
    expect(normalizeSeverity('severe')).toBe(SEVERITY.SEVERE)
  })

  it('trả unknown cho rỗng / null / undefined / giá trị lạ', () => {
    expect(normalizeSeverity(null)).toBe(SEVERITY.UNKNOWN)
    expect(normalizeSeverity(undefined)).toBe(SEVERITY.UNKNOWN)
    expect(normalizeSeverity('')).toBe(SEVERITY.UNKNOWN)
    expect(normalizeSeverity('vô nghĩa')).toBe(SEVERITY.UNKNOWN)
  })

  it('hiểu nhãn tiếng Việt từng dùng trong dữ liệu cũ', () => {
    expect(normalizeSeverity('TB nặng')).toBe(SEVERITY.MODERATELY_SEVERE)
    expect(normalizeSeverity('Nặng')).toBe(SEVERITY.SEVERE)
  })
})

describe('clientSeverity', () => {
  it('đọc trực tiếp severity của hồ sơ, không suy từ điểm bảng hỏi', () => {
    expect(clientSeverity({ severity: 'severe' })).toBe(SEVERITY.SEVERE)
  })

  it('gạch ngang và gạch dưới cho cùng kết quả', () => {
    expect(clientSeverity({ severity: 'moderately-severe' })).toBe(
      clientSeverity({ severity: 'moderately_severe' }),
    )
  })

  it('trả unknown cho client rỗng', () => {
    expect(clientSeverity(null)).toBe(SEVERITY.UNKNOWN)
    expect(clientSeverity({})).toBe(SEVERITY.UNKNOWN)
  })
})

describe('needsSafetyWatch', () => {
  it('true cho nhãn mức vừa–nặng hoặc nặng', () => {
    expect(needsSafetyWatch({ severity: 'moderately-severe' })).toBe(true)
    expect(needsSafetyWatch({ severity: 'severe' })).toBe(true)
  })

  it('false cho mức nhẹ / trung bình', () => {
    expect(needsSafetyWatch({ severity: 'mild' })).toBe(false)
    expect(needsSafetyWatch({ severity: 'moderate' })).toBe(false)
  })

  it('false khi không có dữ liệu', () => {
    expect(needsSafetyWatch({})).toBe(false)
    expect(needsSafetyWatch(null)).toBe(false)
  })
})
