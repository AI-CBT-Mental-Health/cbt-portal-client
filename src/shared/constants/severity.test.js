import { describe, expect, it } from 'vitest'

import {
  PHQ9_THRESHOLDS,
  SEVERITY,
  clientSeverity,
  needsSafetyWatch,
  normalizeSeverity,
  severityFromScore,
} from './severity'

/**
 * Regression test cho bug "gạch ngang vs gạch dưới".
 *
 * Dữ liệu `public/data/*.json` ghi `"severity": "moderately-severe"` (gạch
 * ngang) còn `features/phq9/domain/scoring.js` sinh `"moderately_severe"` (gạch
 * dưới). Trước khi có module này, mọi phép so sánh `=== 'moderately_severe'`
 * với dữ liệu JSON trả `false` → bệnh nhân mức vừa–nặng không bao giờ hiện
 * cảnh báo an toàn. 2 dạng phải cho ra CÙNG kết quả.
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

describe('severityFromScore', () => {
  it('bám đúng ngưỡng thang PHQ-9 chuẩn', () => {
    expect(severityFromScore(0)).toBe(SEVERITY.NONE)
    expect(severityFromScore(4)).toBe(SEVERITY.NONE)
    expect(severityFromScore(5)).toBe(SEVERITY.MILD)
    expect(severityFromScore(9)).toBe(SEVERITY.MILD)
    expect(severityFromScore(10)).toBe(SEVERITY.MODERATE)
    expect(severityFromScore(14)).toBe(SEVERITY.MODERATE)
    expect(severityFromScore(15)).toBe(SEVERITY.MODERATELY_SEVERE)
    expect(severityFromScore(19)).toBe(SEVERITY.MODERATELY_SEVERE)
    expect(severityFromScore(20)).toBe(SEVERITY.SEVERE)
    expect(severityFromScore(27)).toBe(SEVERITY.SEVERE)
  })

  it('trả unknown cho điểm không phải số', () => {
    expect(severityFromScore(null)).toBe(SEVERITY.UNKNOWN)
    expect(severityFromScore('abc')).toBe(SEVERITY.UNKNOWN)
    expect(severityFromScore(NaN)).toBe(SEVERITY.UNKNOWN)
  })

  it('ngưỡng khai báo khớp hành vi', () => {
    expect(PHQ9_THRESHOLDS.moderately_severe).toBe(15)
    expect(PHQ9_THRESHOLDS.severe).toBe(20)
  })
})

describe('clientSeverity', () => {
  it('ưu tiên điểm PHQ-9 hơn nhãn gõ tay sai', () => {
    // Đúng hồ sơ thật trong clients.json: 14 điểm nhưng ghi "moderately-severe".
    expect(clientSeverity({ phq9Score: 14, severity: 'moderately-severe' })).toBe(
      SEVERITY.MODERATE,
    )
  })

  it('gạch ngang và gạch dưới cho cùng kết quả khi không có điểm', () => {
    expect(clientSeverity({ severity: 'moderately-severe' })).toBe(
      clientSeverity({ severity: 'moderately_severe' }),
    )
  })

  it('fallback sang severity khi không có điểm PHQ-9', () => {
    expect(clientSeverity({ severity: 'severe' })).toBe(SEVERITY.SEVERE)
  })

  it('trả unknown cho client rỗng', () => {
    expect(clientSeverity(null)).toBe(SEVERITY.UNKNOWN)
    expect(clientSeverity({})).toBe(SEVERITY.UNKNOWN)
  })
})

describe('needsSafetyWatch', () => {
  it('true cho ngưỡng 15 điểm trở lên', () => {
    expect(needsSafetyWatch({ phq9Score: 15 })).toBe(true)
    expect(needsSafetyWatch({ phq9Score: 20 })).toBe(true)
    expect(needsSafetyWatch({ phq9Score: 27 })).toBe(true)
  })

  it('true cho nhãn gạch ngang mức vừa–nặng', () => {
    expect(needsSafetyWatch({ severity: 'moderately-severe' })).toBe(true)
    expect(needsSafetyWatch({ severity: 'severe' })).toBe(true)
  })

  it('false dưới ngưỡng 15 điểm', () => {
    expect(needsSafetyWatch({ phq9Score: 14 })).toBe(false)
    expect(needsSafetyWatch({ phq9Score: 0 })).toBe(false)
    expect(needsSafetyWatch({ phq9Score: 14, severity: 'moderately-severe' })).toBe(false)
  })

  it('false khi không có dữ liệu', () => {
    expect(needsSafetyWatch({})).toBe(false)
    expect(needsSafetyWatch(null)).toBe(false)
  })
})
