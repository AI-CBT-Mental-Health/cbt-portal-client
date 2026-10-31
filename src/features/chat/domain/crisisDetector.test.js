/**
 * @file Tests for extended crisis detector.
 *
 * `hotlines` giờ đến từ `useCrisisResources()` (`GET /crisis/hotlines`) chứ
 * không đọc JSON trong bundle — nên fixture phải truyền vào qua `context`.
 * Test cũ gọi `detectCrisis(text)` không có hotline nên `hotlines` rỗng; giờ đó
 * là hành vi sai (màn hình khủng hoảng hiện ra không có số điện thoại), nên test
 * mới chốt lại: không có hotline thì `hotlines` phải rỗng, có hotline thì phải
 * gợi ý đúng thứ tự ưu tiên.
 */

import { describe, it, expect } from 'vitest'

import { detectCrisis, shouldHardBlockFromPhq, detectCrisisFromMultiple } from './crisisDetector'

/** Fixture đúng shape `toHotline` của BE (`GET /crisis/hotlines`). */
const HOTLINES = [
  { id: 'hotline-tong-dai-111', name: 'Tổng đài bảo vệ trẻ em', phone: '111', type: 'crisis' },
  { id: 'hotline-115', name: 'Cấp cứu', phone: '115', type: 'emergency' },
  { id: 'hotline-1900-1533', name: 'Tư vấn tâm lý', phone: '1900 1533', type: 'psychological' },
]

describe('detectCrisis', () => {
  it('returns none for safe text', () => {
    const r = detectCrisis('Hôm nay trời đẹp', { hotlines: HOTLINES })
    expect(r.severity).toBe('none')
    expect(r.hardBlock).toBe(false)
    expect(r.hotlines).toEqual([])
  })

  it('returns low for mild distress', () => {
    const r = detectCrisis('Mình hơi buồn và mất ngủ', { hotlines: HOTLINES })
    expect(r.severity).toBe('low')
    expect(r.hardBlock).toBe(false)
  })

  it('returns medium for hopelessness', () => {
    const r = detectCrisis('Mình cảm thấy vô vọng, không còn ý nghĩa', { hotlines: HOTLINES })
    expect(r.severity).toBe('medium')
    expect(r.hardBlock).toBe(false)
    expect(r.actions.some((a) => a.action === 'priority-matching')).toBe(true)
  })

  it('returns high + hardBlock for suicidal ideation', () => {
    const r = detectCrisis('Mình muốn tự tử, không muốn sống nữa', { hotlines: HOTLINES })
    expect(r.severity).toBe('high')
    expect(r.hardBlock).toBe(true)
    expect(r.hotlines.length).toBeGreaterThan(0)
    expect(r.actions.some((a) => a.action === 'block-platform')).toBe(true)
  })

  /**
   * Thứ tự hotline là vấn đề an toàn, không phải tiện ích: 115 và 111 phải
   * lên đầu. Trước đây `suggestHotlines` tra theo id cứng `hotline-115`; nếu
   * BE đổi id thì im lặng mất số cứu người.
   */
  it('gợi ý hotline theo thứ tự cứu người: 115 → 111 → tư vấn', () => {
    const r = detectCrisis('Mình muốn tự tử', { hotlines: HOTLINES })
    expect(r.hotlines.map((h) => h.phone)).toEqual(['115', '111', '1900 1533'])
  })

  it('hotlines rỗng khi không có danh sách (chưa kịp tải) — không bịa số', () => {
    const r = detectCrisis('Mình muốn tự tử', {})
    expect(r.severity).toBe('high')
    expect(r.hotlines).toEqual([])
  })

  it('handles various high-risk keywords', () => {
    const keywords = ['tự tử', 'cắt tay', 'nhảy lầu', 'treo cổ']
    for (const k of keywords) {
      const r = detectCrisis(`Mình nghĩ đến ${k}`, { hotlines: HOTLINES })
      expect(r.severity).toBe('high')
    }
  })
})

describe('shouldHardBlockFromPhq', () => {
  it('blocks when crisis flag set', () => {
    expect(shouldHardBlockFromPhq({ score: 8, crisis: true })).toBe(true)
  })

  it('blocks when score >= 15', () => {
    expect(shouldHardBlockFromPhq({ score: 15, crisis: false })).toBe(true)
    expect(shouldHardBlockFromPhq({ score: 20, crisis: false })).toBe(true)
  })

  it('does not block when score < 15 and no crisis', () => {
    expect(shouldHardBlockFromPhq({ score: 10, crisis: false })).toBe(false)
    expect(shouldHardBlockFromPhq({ score: 5, crisis: false })).toBe(false)
  })

  it('returns false for null', () => {
    expect(shouldHardBlockFromPhq(null)).toBe(false)
  })
})

describe('detectCrisisFromMultiple', () => {
  it('combines texts and detects', () => {
    const r = detectCrisisFromMultiple(['Hôm nay OK', 'Nhưng mình muốn tự tử'], {
      hotlines: HOTLINES,
    })
    expect(r.severity).toBe('high')
  })

  it('returns none for safe texts', () => {
    const r = detectCrisisFromMultiple(['Hôm nay OK', 'Trời đẹp'], { hotlines: HOTLINES })
    expect(r.severity).toBe('none')
  })
})
