import { describe, expect, it } from 'vitest'

import { STATIC_HANDOUTS, filterHandouts } from './staticHandouts'

import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'

describe('static textbook worksheet library', () => {
  it('provides structured worksheets from both manuals with stable ids', () => {
    expect(STATIC_HANDOUTS.length).toBeGreaterThanOrEqual(18)
    expect(new Set(STATIC_HANDOUTS.map((item) => item.id)).size).toBe(STATIC_HANDOUTS.length)
    for (const item of STATIC_HANDOUTS) {
      expect(item.sources).toContain('provider-guide')
      expect(item.sources).toContain('therapist-guide')
      expect(buildWorksheetSnapshot(item)?.fields.length).toBeGreaterThan(0)
    }
  })
  it('combines search, category, source and phase filters', () => {
    const results = filterHandouts(STATIC_HANDOUTS, {
      query: 'suy nghi',
      category: 'cognitive',
      source: 'therapist-guide',
      phase: 'practice',
    })
    expect(results.length).toBeGreaterThan(0)
    expect(
      results.every((item) => item.category === 'cognitive' && item.phase === 'practice'),
    ).toBe(true)
    expect(filterHandouts(STATIC_HANDOUTS, { query: 'khong-co-bai-nay' })).toEqual([])
  })
})
