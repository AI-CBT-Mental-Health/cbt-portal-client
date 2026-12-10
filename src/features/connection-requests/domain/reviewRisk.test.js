import { describe, expect, it } from 'vitest'

import { countCrisisFlags, hasCrisisFlag } from './reviewRisk'

/**
 * Cờ khủng hoảng là quyết định "ca này có cần ưu tiên không" ở màn hình duyệt
 * của supervisor. Sai một chiều thì hậu quả là ngược nhau:
 *  - Bỏ sót (`false` khi thật ra có) → ca nguy hiểm bị chôn cuối hàng đợi.
 *  - Bịa thêm (`true` khi không có) → mất niềm tin vào cờ, và tạo cảm giác
 *    "mọi ca đều khủng hoảng" làm mất tác dụng của việc ưu tiên.
 *
 * Cờ tính từ formulation 5P và câu trả lời an toàn của bệnh nhân.
 */
describe('hasCrisisFlag', () => {
  it('false khi không có intake', () => {
    expect(hasCrisisFlag(null)).toBe(false)
    expect(hasCrisisFlag(undefined)).toBe(false)
  })

  it('false khi intake rỗng — thiếu dữ liệu không phải là khủng hoảng', () => {
    expect(hasCrisisFlag({})).toBe(false)
    expect(hasCrisisFlag({ safetyAnswer: 'no' })).toBe(false)
  })

  it('true khi bệnh nhân trả lời có nguy hiểm tức thì', () => {
    expect(hasCrisisFlag({ safetyAnswer: 'yes' })).toBe(true)
  })

  it('true khi formulation rủi ro cao', () => {
    expect(
      hasCrisisFlag({
        safetyAnswer: 'no',
        formulation: { riskAssessment: { level: 'high', immediateDanger: false } },
      }),
    ).toBe(true)
  })

  it('true khi formulation có nguy hiểm tức thì', () => {
    expect(
      hasCrisisFlag({
        safetyAnswer: 'no',
        formulation: { riskAssessment: { level: 'moderate', immediateDanger: true } },
      }),
    ).toBe(true)
  })

  it('true khi formulation có immediateDanger ở cấp ngoài', () => {
    expect(
      hasCrisisFlag({
        formulation: { immediateDanger: true, riskAssessment: { level: 'low' } },
      }),
    ).toBe(true)
  })

  it('false khi formulation rủi ro thấp / trung bình / chưa xác định', () => {
    for (const level of ['low', 'moderate', 'unknown']) {
      expect(
        hasCrisisFlag({
          safetyAnswer: 'no',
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

  it('đếm cả ca an toàn tức thì lẫn ca rủi ro cao trong formulation', () => {
    const requests = [
      { intake: { safetyAnswer: 'yes' } },
      { intake: { safetyAnswer: 'no', formulation: { riskAssessment: { level: 'high' } } } },
      { intake: { safetyAnswer: 'no', formulation: { riskAssessment: { level: 'low' } } } },
      { intake: null },
      {},
    ]
    expect(countCrisisFlags(requests)).toBe(2)
  })
})
