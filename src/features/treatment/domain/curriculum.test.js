/**
 * @file Tests for curriculum domain logic.
 */

import { describe, it, expect } from 'vitest'

import {
  severityInRange,
  populationMatches,
  validateCurriculumForClient,
  scoreCurriculumForClient,
  recommendCurricula,
  extractSessionObjectives,
  nextSessionAfter,
  calculateCurriculumProgress,
  recommendSessionCount,
} from './curriculum'

const SAMPLE_CURRICULUM = {
  id: 'curriculum-depression-001',
  title: 'Brief CBT Depression',
  minSeverity: 'mild',
  maxSeverity: 'moderately-severe',
  populationSuitability: ['adults', 'older_adults', 'telehealth_ok', 'comorbidity_ok'],
  targetSpecialty: ['Trầm cảm', 'Lo âu'],
  sessionCount: 8,
  // KHÔNG có field `homework` — giáo trình không soạn sẵn bài tập.
  sessions: [
    { number: 1, title: 'Buổi 1', objectives: ['obj1'] },
    { number: 2, title: 'Buổi 2', objectives: ['obj2'] },
    { number: 3, title: 'Buổi 3', objectives: ['obj3'] },
  ],
}

describe('severityInRange', () => {
  it('returns true when client severity within range', () => {
    expect(severityInRange('mild', 'mild', 'moderately-severe')).toBe(true)
    expect(severityInRange('moderate', 'mild', 'moderately-severe')).toBe(true)
  })
  it('returns false when out of range', () => {
    expect(severityInRange('severe', 'mild', 'moderately-severe')).toBe(false)
    expect(severityInRange('none', 'mild', 'moderately-severe')).toBe(false)
  })

  // Regression: SEVERITY_RANK trước đây chỉ có khoá gạch ngang nên chuỗi gạch
  // dưới (`moderately_severe`) rơi về fallback 1 (= mild) và bị xếp nhầm hạng.
  it('treats underscore and hyphen severity as equivalent', () => {
    expect(severityInRange('moderately_severe', 'mild', 'moderately-severe')).toBe(true)
    expect(severityInRange('moderately-severe', 'mild', 'moderately_severe')).toBe(true)
    expect(severityInRange('moderate', 'mild', 'moderately_severe')).toBe(true)
  })

  it('does not downgrade an out-of-range moderately-severe client to mild', () => {
    // Gạch dưới + range kết thúc ở `moderate` -> client nặng hơn -> false.
    // Trước fix: client bị hạ về rank 1 (mild) -> true (sai).
    expect(severityInRange('moderately_severe', 'mild', 'moderate')).toBe(false)
    expect(severityInRange('severe', 'mild', 'moderate')).toBe(false)
  })

  it('accepts both none and minimal as the lowest severity', () => {
    expect(severityInRange('none', 'none', 'severe')).toBe(true)
    expect(severityInRange('minimal', 'none', 'severe')).toBe(true)
    expect(severityInRange('none', 'minimal', 'severe')).toBe(true)
  })
})

describe('populationMatches', () => {
  it('returns true when client populations overlap', () => {
    expect(populationMatches(['adults'], ['adults', 'older_adults'])).toBe(true)
  })
  it('returns true when client has no populations (no constraint)', () => {
    expect(populationMatches([], ['adults'])).toBe(true)
    expect(populationMatches(null, ['adults'])).toBe(true)
  })
  it('returns false when no overlap', () => {
    expect(populationMatches(['veterans'], ['adults'])).toBe(false)
  })

  // Regression: `curriculumPops` undefined từng làm `.includes` ném TypeError.
  it('does not throw when curriculum has no population list', () => {
    expect(() => populationMatches(['adults'], undefined)).not.toThrow()
    expect(populationMatches(['adults'], undefined)).toBe(false)
    expect(populationMatches(['adults'], null)).toBe(false)
  })
})

describe('validateCurriculumForClient', () => {
  it('validates curriculum for typical adult client', () => {
    const result = validateCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 8, // mild
      populations: ['adults'],
    })
    expect(result.valid).toBe(true)
    expect(result.reasons).toEqual([])
  })

  it('invalidates curriculum with severe client', () => {
    const result = validateCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 22, // severe
      populations: ['adults'],
    })
    expect(result.valid).toBe(false)
    expect(result.reasons.some((r) => r.includes('nghiêm trọng'))).toBe(true)
  })

  it('blocks when crisis detected', () => {
    const result = validateCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 18,
      hasCrisis: true,
    })
    expect(result.valid).toBe(false)
    expect(result.reasons.some((r) => r.includes('khủng hoản'))).toBe(true)
  })

  it('adds warning for Axis II', () => {
    const result = validateCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 8,
      hasAxisII: true,
    })
    expect(result.warnings.some((w) => w.includes('Axis II'))).toBe(true)
  })
})

describe('scoreCurriculumForClient', () => {
  it('scores high for perfect match', () => {
    const score = scoreCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 8, // mild
      populations: ['adults'],
      specialtyNeeded: ['Trầm cảm'],
    })
    expect(score).toBeGreaterThan(80)
  })

  it('scores low for mismatch', () => {
    const score = scoreCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 25, // severe - out of range
      populations: ['veterans'],
      specialtyNeeded: ['PTSD'],
    })
    expect(score).toBeLessThan(40)
  })

  // Regression: partial-credit nhánh đọc SEVERITY_RANK trực tiếp nên chuỗi
  // gạch dưới từng bị hạ về rank 1 (= mild) -> cho điểm "gần range" 15/10.
  it('scores an out-of-range severe client below a mild client', () => {
    // `phq9Score: 22` -> level 'severe' (gạch dưới), ngoài range [mild, moderately-severe].
    const severeClient = scoreCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 22,
      populations: ['adults'],
    })
    const mildClient = scoreCurriculumForClient(SAMPLE_CURRICULUM, {
      phq9Score: 8, // mild -> trong range
      populations: ['adults'],
    })
    expect(severeClient).toBeLessThan(mildClient)
  })
})

describe('recommendCurricula', () => {
  it('returns top N curricula sorted by score', () => {
    const curricula = [
      SAMPLE_CURRICULUM,
      { ...SAMPLE_CURRICULUM, id: 'c2', targetSpecialty: ['PTSD'] },
      { ...SAMPLE_CURRICULUM, id: 'c3', targetSpecialty: ['Mất ngủ'] },
    ]
    const result = recommendCurricula(
      curricula,
      {
        phq9Score: 8,
        populations: ['adults'],
        specialtyNeeded: ['Trầm cảm'],
      },
      2,
    )
    expect(result).toHaveLength(2)
    expect(result[0].score).toBeGreaterThanOrEqual(result[1].score)
  })
})

describe('extractSessionObjectives', () => {
  it('returns objectives for given session number', () => {
    const objs = extractSessionObjectives(SAMPLE_CURRICULUM, 1)
    expect(objs).toEqual(['obj1'])
  })
  it('returns empty array for missing session', () => {
    expect(extractSessionObjectives(SAMPLE_CURRICULUM, 99)).toEqual([])
  })
})

describe('nextSessionAfter', () => {
  it('returns next session not yet completed', () => {
    const result = nextSessionAfter(SAMPLE_CURRICULUM, [{ sessionNumber: 1, status: 'graded' }])
    expect(result.nextSession).toBe(2)
  })

  it('does NOT suggest homework (giao riêng cho từng bệnh nhân)', () => {
    const result = nextSessionAfter(SAMPLE_CURRICULUM, [{ sessionNumber: 1, status: 'graded' }])
    expect(result).not.toHaveProperty('suggestedHomework')
  })

  it('returns sessionCount when all completed', () => {
    const result = nextSessionAfter(SAMPLE_CURRICULUM, [
      { sessionNumber: 1, status: 'graded' },
      { sessionNumber: 2, status: 'graded' },
      { sessionNumber: 3, status: 'graded' },
    ])
    expect(result.nextSession).toBe(8) // sessionCount
  })

  it('treats status "completed" as done', () => {
    const result = nextSessionAfter(SAMPLE_CURRICULUM, [{ sessionNumber: 1, status: 'completed' }])
    expect(result.nextSession).toBe(2)
  })
})

describe('calculateCurriculumProgress', () => {
  it('returns 0 with no completed sessions', () => {
    expect(calculateCurriculumProgress(SAMPLE_CURRICULUM, [])).toBe(0)
  })
  it('returns 50 with half completed', () => {
    const progress = calculateCurriculumProgress(SAMPLE_CURRICULUM, [
      { sessionNumber: 1, status: 'graded' },
      { sessionNumber: 2, status: 'graded' },
      { sessionNumber: 3, status: 'graded' },
      { sessionNumber: 4, status: 'graded' },
    ])
    expect(progress).toBe(50)
  })

  // Regression: `completedSessions` undefined từng làm `.filter` ném TypeError.
  it('does not throw when completed sessions list is missing', () => {
    expect(() => calculateCurriculumProgress(SAMPLE_CURRICULUM, undefined)).not.toThrow()
    expect(calculateCurriculumProgress(SAMPLE_CURRICULUM, undefined)).toBe(0)
    expect(calculateCurriculumProgress(SAMPLE_CURRICULUM, null)).toBe(0)
  })
})

describe('recommendSessionCount', () => {
  it.each([3, 12, 22])('leaves the treatment length to the therapist for PHQ-9 %i', (score) => {
    expect(recommendSessionCount(score)).toEqual({
      recommended: null,
      min: 4,
      max: 8,
      reason: expect.stringContaining('tham vấn viên'),
      source: 'Provider Guide 2021, tr. 7–8; Therapist Guide 2008, tr. 6–7',
    })
  })

  it('does not recommend medication from a screening score', () => {
    expect(recommendSessionCount(22).reason).not.toMatch(/thuốc|là đủ/i)
  })
})
