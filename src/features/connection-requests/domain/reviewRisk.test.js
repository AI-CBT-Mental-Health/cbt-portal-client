import { describe, expect, it } from 'vitest'

import { countCrisisFlags, hasCrisisFlag } from './reviewRisk'

/**
 * Cờ khủng hoảng là quyết định "ca này có cần ưu tiên không" ở màn hình duyệt
 * của supervisor. Sai một chiều thì hậu quả là ngược nhau:
 *  - Bỏ sót (`false` khi thật ra có) → ca nguy hiểm bị chôn cuối hàng đợi.
 *  - Bịa thêm (`true` khi không có) → mất niềm tin vào cờ, và tạo cảm giác
 *    "mọi ca đều khủng hoảng" làm mất tác dụng của việc ưu tiên.
 *
 * Vì vậy hàm này được kiểm thử ở mức đơn vị, tách khỏi component.
 */
describe('hasCrisisFlag', () => {
  it('false khi không có intake', () => {
    expect(hasCrisisFlag(null)).toBe(false)
    expect(hasCrisisFlag(undefined)).toBe(false)
  })

  it('false khi intake rỗng — thiếu dữ liệu không phải là khủng hoảng', () => {
    expect(hasCrisisFlag({})).toBe(false)
    expect(hasCrisisFlag({ phq9Score: null, phq9Severity: null, phq9Crisis: false })).toBe(false)
  })

  it('true khi cờ PHQ-9 cũ bật (bệnh nhân đã làm bảng hỏi)', () => {
    expect(hasCrisisFlag({ phq9Crisis: true })).toBe(true)
  })

  it('true khi formulation rủi ro cao — kể cả phq9Crisis = false', () => {
    expect(
      hasCrisisFlag({
        phq9Crisis: false,
        formulation: { riskAssessment: { level: 'high', immediateDanger: false } },
      }),
    ).toBe(true)
  })

  it('true khi formulation có nguy hiểm tức thì', () => {
    expect(
      hasCrisisFlag({
        phq9Crisis: false,
        formulation: { riskAssessment: { level: 'moderate', immediateDanger: true } },
      }),
    ).toBe(true)
  })

  it('true khi formulation có immediateDanger ở cấp ngoài', () => {
    expect(
      hasCrisisFlag({
        phq9Crisis: false,
        formulation: { immediateDanger: true, riskAssessment: { level: 'low' } },
      }),
    ).toBe(true)
  })

  it('false khi formulation rủi ro thấp / trung bình / chưa xác định', () => {
    for (const level of ['low', 'moderate', 'unknown']) {
      expect(
        hasCrisisFlag({
          phq9Crisis: false,
          formulation: { riskAssessment: { level, immediateDanger: false } },
        }),
      ).toBe(false)
    }
  })
})

describe('countCrisisFlags', () => {
  it('0 cho danh sách rỗng hoặc không phải mảng', () => {
    expect(countCrisisFlags([])).toBe(0)
    expect(countCrisisFlags(null)).toBe(0)
  })

  it('đếm cả ca có cờ PHQ-9 lẫn ca rủi ro cao trong formulation', () => {
    const requests = [
      { intake: { phq9Crisis: true } },
      { intake: { phq9Crisis: false, formulation: { riskAssessment: { level: 'high' } } } },
      { intake: { phq9Crisis: false, formulation: { riskAssessment: { level: 'low' } } } },
      { intake: null },
      {},
    ]
    expect(countCrisisFlags(requests)).toBe(2)
  })
})
