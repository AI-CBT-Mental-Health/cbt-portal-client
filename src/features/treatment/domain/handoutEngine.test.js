/**
 * @file Tests for handout engine + validation.
 */

import { describe, it, expect } from 'vitest'
import {
  executeHandout,
  generateRubric,
  computeExerciseSummary,
  analyzeMoodTrend,
} from './handoutEngine'

describe('executeHandout - thought record 7-col', () => {
  it('succeeds with full data', () => {
    const result = executeHandout('thought-record-7col', {
      situation: 'Bị sếp phê bình',
      automaticThought: 'Mình vô dụng',
      emotion: 'Buồn (80)',
      evidenceFor: 'Hay sai sót',
      evidenceAgainst: 'Được khen tuần trước',
      alternativeThought: 'Mình có thể cải thiện',
      rateMoodBefore: 30,
      rateMoodNow: 60,
    })
    expect(result.valid).toBe(true)
    expect(result.outputs.completed).toBe(true)
    // Thought Record delta uses evidenceFor/evidenceAgainst balance,
    // not mood. Khi cả hai phía đều có, `balanced` = true.
    expect(result.moodDelta.balanced).toBe(true)
  })

  it('fails with missing required', () => {
    const result = executeHandout('thought-record-7col', {
      situation: 'X',
      automaticThought: 'Y',
      emotion: 'Z',
    })
    expect(result.valid).toBe(false)
    expect(result.errors.length).toBeGreaterThan(0)
  })
})

describe('executeHandout - SOLVED', () => {
  it('detects YES answer as worked', () => {
    const result = executeHandout('solved-problem-solving', {
      specificProblem: 'X',
      openMind: 'Y',
      listSolutions: 'Z',
      prosAndCons: 'A',
      verify: 'B',
      enact: 'C',
      decide: 'YES',
    })
    expect(result.valid).toBe(true)
    expect(result.outputs.worked).toBe(true)
  })
})

describe('executeHandout - rating-moods', () => {
  it('calculates average mood', () => {
    const result = executeHandout('rating-moods', {
      event1: 'A', mood1: 50,
      event2: 'B', mood2: 70,
      event3: '', mood3: '',
      event4: '', mood4: '',
    })
    expect(result.valid).toBe(true)
    expect(result.outputs.eventCount).toBe(2)
    expect(result.outputs.avgMood).toBe(60)
  })
})

describe('generateRubric', () => {
  it('gives high score for complete submission', () => {
    const result = generateRubric('thought-record-7col', {
      situation: 'X',
      automaticThought: 'Y',
      emotion: 'Z',
      evidenceFor: 'A',
      evidenceAgainst: 'B',
      alternativeThought: 'Câu suy nghĩ thay thế khá dài và chi tiết cho bonus',
      rateMoodNow: 50,
    })
    expect(result.score).toBeGreaterThanOrEqual(6)
  })

  it('gives low score for incomplete', () => {
    const result = generateRubric('thought-record-7col', {
      situation: 'X',
    })
    expect(result.score).toBeLessThan(5)
  })
})

describe('analyzeMoodTrend', () => {
  it('detects improving trend', () => {
    const result = analyzeMoodTrend([
      { sessionNumber: 1, before: 80, after: 60 },
      { sessionNumber: 2, before: 70, after: 40 },
      { sessionNumber: 3, before: 60, after: 30 },
    ])
    expect(result.trend).toBe('improving')
  })

  it('detects worsening trend', () => {
    const result = analyzeMoodTrend([
      { sessionNumber: 1, before: 30, after: 50 },
      { sessionNumber: 2, before: 40, after: 60 },
    ])
    expect(result.trend).toBe('worsening')
  })

  it('detects stable', () => {
    const result = analyzeMoodTrend([
      { sessionNumber: 1, before: 50, after: 45 },
      { sessionNumber: 2, before: 50, after: 50 },
    ])
    expect(result.trend).toBe('stable')
  })

  it('returns stable for empty', () => {
    expect(analyzeMoodTrend([]).trend).toBe('stable')
  })
})