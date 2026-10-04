/**
 * @file Tests for extended crisis detector.
 */

import { describe, it, expect } from 'vitest'
import { detectCrisis, shouldHardBlockFromPhq, detectCrisisFromMultiple } from './crisisDetector'

describe('detectCrisis', () => {
  it('returns none for safe text', () => {
    const r = detectCrisis('Hôm nay trời đẹp')
    expect(r.severity).toBe('none')
    expect(r.hardBlock).toBe(false)
  })

  it('returns low for mild distress', () => {
    const r = detectCrisis('Mình hơi buồn và mất ngủ')
    expect(r.severity).toBe('low')
    expect(r.hardBlock).toBe(false)
  })

  it('returns medium for hopelessness', () => {
    const r = detectCrisis('Mình cảm thấy vô vọng, không còn ý nghĩa')
    expect(r.severity).toBe('medium')
    expect(r.hardBlock).toBe(false)
    expect(r.actions.some((a) => a.action === 'priority-matching')).toBe(true)
  })

  it('returns high + hardBlock for suicidal ideation', () => {
    const r = detectCrisis('Mình muốn tự tử, không muốn sống nữa')
    expect(r.severity).toBe('high')
    expect(r.hardBlock).toBe(true)
    expect(r.hotlines.length).toBeGreaterThan(0)
    expect(r.actions.some((a) => a.action === 'block-platform')).toBe(true)
  })

  it('handles various high-risk keywords', () => {
    const keywords = ['tự tử', 'cắt tay', 'nhảy lầu', 'treo cổ']
    for (const k of keywords) {
      const r = detectCrisis(`Mình nghĩ đến ${k}`)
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
    const r = detectCrisisFromMultiple(['Hôm nay OK', 'Nhưng mình muốn tự tử'])
    expect(r.severity).toBe('high')
  })

  it('returns none for safe texts', () => {
    const r = detectCrisisFromMultiple(['Hôm nay OK', 'Trời đẹp'])
    expect(r.severity).toBe('none')
  })
})