/**
 * @file Tests for homeworkPolicy — quy tắc "giáo trình không soạn sẵn bài tập".
 */

import { describe, it, expect } from 'vitest'

import {
  applyCoursePatch,
  normalizeCurriculum,
  normalizeCurriculumSession,
  stripCurriculumHomework,
  stripSessionHomework,
} from './homeworkPolicy'

describe('stripSessionHomework', () => {
  it('removes homework field and keeps the rest', () => {
    const result = stripSessionHomework({
      number: 1,
      title: 'Buổi 1',
      objectives: ['a'],
      agenda: [{ item: 'x', minutes: 10 }],
      homework: [{ handoutId: 'thought-record-3col', title: 'Thought Record' }],
    })
    expect(result).not.toHaveProperty('homework')
    expect(result.title).toBe('Buổi 1')
    expect(result.objectives).toEqual(['a'])
  })

  it('returns input untouched when no homework', () => {
    const s = { number: 1, title: 'Buổi 1' }
    expect(stripSessionHomework(s)).toEqual(s)
  })

  it('handles null', () => {
    expect(stripSessionHomework(null)).toBeNull()
  })

  it('does NOT mutate the original object', () => {
    const original = { number: 1, title: 'Buổi 1', homework: [{ handoutId: 'h1' }] }
    stripSessionHomework(original)
    expect(original.homework).toHaveLength(1)
  })
})

describe('stripCurriculumHomework', () => {
  it('strips every session', () => {
    const curriculum = {
      id: 'c1',
      sessions: [
        { number: 1, homework: [{ handoutId: 'h1' }] },
        { number: 2, homework: [{ handoutId: 'h2' }] },
        { number: 3 },
      ],
    }
    const result = stripCurriculumHomework(curriculum)
    expect(result.sessions.every((s) => !('homework' in s))).toBe(true)
    expect(result.id).toBe('c1')
  })

  it('handles curriculum with no sessions', () => {
    expect(stripCurriculumHomework({ id: 'c1' }).sessions).toEqual([])
  })
})

describe('normalizeCurriculumSession', () => {
  it('fills defaults for missing fields', () => {
    const s = normalizeCurriculumSession({}, 0, 45)
    expect(s).toEqual({
      number: 1,
      title: '',
      description: '',
      durationMin: 45,
      objectives: [],
      agenda: [],
    })
  })

  it('renumbers sessions to 1..N by index', () => {
    const s = normalizeCurriculumSession({ number: 99, title: 'X' }, 4, 50)
    expect(s.number).toBe(5)
  })

  it('coerces non-array objectives/agenda to empty arrays', () => {
    const s = normalizeCurriculumSession({ objectives: 'nope', agenda: null }, 0, 50)
    expect(s.objectives).toEqual([])
    expect(s.agenda).toEqual([])
  })

  it('preserves valid objectives/agenda', () => {
    const s = normalizeCurriculumSession(
      { objectives: ['a'], agenda: [{ item: 'x', minutes: 5 }] },
      0,
      50,
    )
    expect(s.objectives).toEqual(['a'])
    expect(s.agenda[0].minutes).toBe(5)
  })
})

describe('normalizeCurriculum', () => {
  it('materializes sessionCount sessions and strips homework', () => {
    const curriculum = normalizeCurriculum(
      {
        id: 'c1',
        sessionCount: 3,
        sessionDurationMin: 50,
        sessions: [{ number: 1, title: 'A', homework: [{ handoutId: 'h' }] }],
      },
      50,
    )
    expect(curriculum.sessions).toHaveLength(3)
    expect(curriculum.sessions[0].title).toBe('A')
    expect(curriculum.sessions[1].title).toBe('')
    expect(curriculum.sessions.every((s) => !('homework' in s))).toBe(true)
  })

  it('derives sessionCount from sessions length when absent', () => {
    const curriculum = normalizeCurriculum(
      { id: 'c1', sessions: [{ number: 1, title: 'A' }, { number: 2, title: 'B' }] },
      50,
    )
    expect(curriculum.sessionCount).toBe(2)
  })

  it('handles null', () => {
    expect(normalizeCurriculum(null, 50)).toBeNull()
  })
})

describe('applyCoursePatch', () => {
  it('merges patch without mutating original', () => {
    const original = { id: 'c1', title: 'Old', students: 5 }
    const result = applyCoursePatch(original, { title: 'New' })
    expect(result.title).toBe('New')
    expect(result.students).toBe(5)
    expect(result.updatedAt).toBeTruthy()
    expect(original.title).toBe('Old')
  })

  it('returns null for null curriculum', () => {
    expect(applyCoursePatch(null, { title: 'x' })).toBeNull()
  })
})
