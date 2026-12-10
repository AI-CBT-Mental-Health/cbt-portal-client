import { describe, expect, it } from 'vitest'

import { STATIC_HANDOUTS, filterHandouts } from './staticHandouts'

import { buildWorksheetSnapshot } from '@/features/curricula/domain/worksheetAssignment'

describe('static textbook worksheet library', () => {
  it('contains only seven cited, table-layout worksheets verified in both manuals', () => {
    expect(STATIC_HANDOUTS).toHaveLength(7)
    expect(new Set(STATIC_HANDOUTS.map((item) => item.id)).size).toBe(7)
    for (const item of STATIC_HANDOUTS) {
      expect(item.sources).toEqual(['provider-guide', 'therapist-guide'])
      expect(item.layout.type).toBe('table')
      expect(item.source).toMatch(/Provider Guide 2021, tr\. \d+; Therapist Guide 2008, tr\. \d+/)
      expect(buildWorksheetSnapshot(item)?.fields.length).toBeGreaterThan(0)
      expect(buildWorksheetSnapshot(item)?.layout).toEqual(item.layout)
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
