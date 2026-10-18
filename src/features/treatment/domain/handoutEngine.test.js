/**
 * @file Tests for handout engine + validation.
 *
 * Catalog schema (3 form: Thought Record 7-col, SOLVED, Rating Moods) truoc
 * day duoc hardcode trong `handouts.js` qua `FIXTURE_SERVICE`. Sau refactor,
 * schema do counselor/admin tao tren server va FE chi load tu API.
 *
 * Test phai tu wire fixture (giong production app o `ClientExercisesPage`)
 * thong qua `setHandoutService(...)` truoc khi goi `executeHandout`.
 */

import { describe, it, expect, beforeAll } from 'vitest'

import {
  executeHandout,
  generateRubric,
  computeExerciseSummary,
  analyzeMoodTrend,
} from './handoutEngine'
import { setHandoutService, createHandoutServiceFromList } from './handouts'

/**
 * Fixture giong catalog 3 handout dang test (schema khop voi 3 schema
 * hardcode cu, giu nguyen de test khong phai sua nhieu).
 */
const FIXTURE_LIST = [
  {
    id: 'thought-record-7col',
    title: 'Thought Record 7 cot',
    fields: [
      { id: 'situation', label: 'Tinh huong', type: 'text', required: true },
      { id: 'automaticThought', label: 'Suy nghi tu dong', type: 'textarea', required: true },
      { id: 'emotion', label: 'Cam xuc', type: 'text', required: true },
      { id: 'evidenceFor', label: 'Bang chung ung ho', type: 'textarea', required: true },
      { id: 'evidenceAgainst', label: 'Bang chung phan bac', type: 'textarea', required: true },
      { id: 'alternativeThought', label: 'Suy nghi thay the', type: 'textarea', required: true },
      { id: 'rateMoodBefore', label: 'Tam truoc (0-100)', type: 'number', required: true },
      { id: 'rateMoodNow', label: 'Tam sau (0-100)', type: 'number', required: true },
    ],
  },
  {
    id: 'solved-problem-solving',
    title: 'SOLVED Problem Solving',
    fields: [
      { id: 'specificProblem', label: 'Van de cu the', type: 'text', required: true },
      { id: 'openMind', label: 'Mo long', type: 'textarea', required: true },
      { id: 'listSolutions', label: 'Liet ke giai phap', type: 'textarea', required: true },
      { id: 'prosAndCons', label: 'Uu/nhuoc', type: 'textarea', required: true },
      { id: 'verify', label: 'Xac minh', type: 'textarea', required: true },
      { id: 'enact', label: 'Hanh dong', type: 'textarea', required: true },
      { id: 'decide', label: 'Quyet dinh', type: 'text', required: true },
    ],
  },
  {
    id: 'rating-moods',
    title: 'Nhat ky hoat dong & tam trang',
    fields: [
      { id: 'event1', label: 'Hoat dong 1', type: 'text', required: true },
      { id: 'mood1', label: 'Tam trang 1 (0-100)', type: 'number', required: true },
      { id: 'event2', label: 'Hoat dong 2', type: 'text' },
      { id: 'mood2', label: 'Tam trang 2 (0-100)', type: 'number' },
      { id: 'event3', label: 'Hoat dong 3', type: 'text' },
      { id: 'mood3', label: 'Tam trang 3 (0-100)', type: 'number' },
      { id: 'event4', label: 'Hoat dong 4', type: 'text' },
      { id: 'mood4', label: 'Tam trang 4 (0-100)', type: 'number' },
    ],
  },
]

// Wire service truoc khi chay test (giong production app wire tu useHandouts).
beforeAll(() => {
  setHandoutService(createHandoutServiceFromList(FIXTURE_LIST))
})

describe('executeHandout - thought record 7-col', () => {
  it('succeeds with full data', () => {
    const result = executeHandout('thought-record-7col', {
      situation: 'Bi sep phe binh',
      automaticThought: 'Minh vo dung',
      emotion: 'Buon (80)',
      evidenceFor: 'Hay sai sot',
      evidenceAgainst: 'Duoc khen tuan truoc',
      alternativeThought: 'Minh co the cai thien',
      rateMoodBefore: 30,
      rateMoodNow: 60,
    })
    expect(result.valid).toBe(true)
    expect(result.outputs.completed).toBe(true)
    // Thought Record delta uses evidenceFor/evidenceAgainst balance,
    // not mood. Khi ca hai phia deu co, `balanced` = true.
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
      alternativeThought: 'Cau suy nghi thay the kha dai va chi tiet cho bonus',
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