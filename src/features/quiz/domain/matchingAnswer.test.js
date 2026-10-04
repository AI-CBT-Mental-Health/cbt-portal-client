/**
 * @file matchingAnswer.test.js — unit tests cho pure helpers của matching/memory.
 * Target coverage: ≥ 80% of features/quiz/domain/matchingAnswer.js
 */

import { describe, expect, it } from 'vitest'

import {
  countMatchingProgress,
  countMemoryProgress,
  findLeftByRight,
  isPairCorrect,
  linkPair,
  matchingAnswerKey,
  memoryCardIdOf,
  rightIdOf,
  unlinkPair,
  MEMORY_CARD_SUFFIX,
  MEMORY_MATCHED,
  RIGHT_SUFFIX,
} from './matchingAnswer'

const PAIRS = [
  { id: 'quts-002-p1', left: 'Catastrophizing', right: 'Nếu trượt kỳ thi, cuộc đời kết thúc' },
  { id: 'quts-002-p2', left: 'Mind Reading', right: 'Anh không gọi → chắc anh không yêu mình' },
]

const MEMORY_PAIRS = [
  { id: 'p1', face1: 'Chó', face2: 'Dog' },
  { id: 'p2', face1: 'Mèo', face2: 'Cat' },
]

describe('rightIdOf', () => {
  it('appends the right suffix', () => {
    expect(rightIdOf(PAIRS[0])).toBe(`quts-002-p1${RIGHT_SUFFIX}`)
    expect(rightIdOf(PAIRS[1])).toBe(`quts-002-p2${RIGHT_SUFFIX}`)
  })
  it('produces an id DIFFERENT from the left id (core of the bug fix)', () => {
    expect(rightIdOf(PAIRS[0])).not.toBe(PAIRS[0].id)
  })
})

describe('matchingAnswerKey', () => {
  it('builds the full correct answer object', () => {
    expect(matchingAnswerKey(PAIRS)).toEqual({
      'quts-002-p1': 'quts-002-p1::right',
      'quts-002-p2': 'quts-002-p2::right',
    })
  })
  it('returns empty object for no pairs', () => {
    expect(matchingAnswerKey([])).toEqual({})
  })
})

describe('isPairCorrect', () => {
  it('true when left maps to its own right id', () => {
    expect(isPairCorrect({ 'quts-002-p1': 'quts-002-p1::right' }, PAIRS[0])).toBe(true)
  })
  it('false when mapped to a different right', () => {
    expect(isPairCorrect({ 'quts-002-p1': 'quts-002-p2::right' }, PAIRS[0])).toBe(false)
  })
  it('false for the legacy self-mapping format', () => {
    expect(isPairCorrect({ 'quts-002-p1': 'quts-002-p1' }, PAIRS[0])).toBe(false)
  })
  it('false when unmapped / answer missing', () => {
    expect(isPairCorrect({}, PAIRS[0])).toBe(false)
    expect(isPairCorrect(undefined, PAIRS[0])).toBe(false)
  })
})

describe('findLeftByRight', () => {
  it('finds the left that owns a given right id', () => {
    expect(findLeftByRight({ a: 'b::right' }, 'b::right')).toEqual({ id: 'a' })
  })
  it('returns null when the right is unowned', () => {
    expect(findLeftByRight({ a: 'b::right' }, 'z::right')).toBeNull()
  })
  it('returns null for invalid answer', () => {
    expect(findLeftByRight(null, 'b::right')).toBeNull()
  })
})

describe('linkPair', () => {
  it('creates a new mapping without mutating the input (immutability)', () => {
    const before = {}
    const after = linkPair(before, 'a', 'b::right')
    expect(before).toEqual({})
    expect(after).toEqual({ a: 'b::right' })
    expect(after).not.toBe(before)
  })
  it('re-links a left that already had a different right', () => {
    expect(linkPair({ a: 'b::right' }, 'a', 'c::right')).toEqual({ a: 'c::right' })
  })
  it('steals a right from another left without leaving a duplicate', () => {
    const next = linkPair({ a: 'b::right' }, 'c', 'b::right')
    expect(next).toEqual({ c: 'b::right' })
  })
  it('handles an undefined previous answer', () => {
    expect(linkPair(undefined, 'a', 'b::right')).toEqual({ a: 'b::right' })
  })
  it('is idempotent when linking the same pair twice', () => {
    const once = linkPair({}, 'a', 'b::right')
    expect(linkPair(once, 'a', 'b::right')).toEqual(once)
  })
})

describe('unlinkPair', () => {
  it('removes only the targeted left', () => {
    expect(unlinkPair({ a: 'x::right', b: 'y::right' }, 'a')).toEqual({ b: 'y::right' })
  })
  it('does not mutate the input', () => {
    const before = { a: 'x::right' }
    unlinkPair(before, 'a')
    expect(before).toEqual({ a: 'x::right' })
  })
  it('tolerates an undefined answer', () => {
    expect(unlinkPair(undefined, 'a')).toEqual({})
  })
})

describe('countMatchingProgress', () => {
  it('counts fully-correct pairs', () => {
    const ans = matchingAnswerKey(PAIRS)
    expect(countMatchingProgress(PAIRS, ans)).toEqual({ correct: 2, total: 2, complete: true })
  })
  it('counts partial progress', () => {
    const ans = { 'quts-002-p1': 'quts-002-p1::right' }
    expect(countMatchingProgress(PAIRS, ans)).toEqual({ correct: 1, total: 2, complete: false })
  })
  it('reports zero for an empty answer', () => {
    expect(countMatchingProgress(PAIRS, {})).toEqual({ correct: 0, total: 2, complete: false })
  })
  it('never marks complete with no pairs', () => {
    expect(countMatchingProgress([], {})).toEqual({ correct: 0, total: 0, complete: false })
  })
  it('tolerates undefined pairs', () => {
    expect(countMatchingProgress(undefined, undefined).total).toBe(0)
  })
})

describe('memoryCardIdOf', () => {
  it('derives the two card ids of a pair', () => {
    expect(memoryCardIdOf(MEMORY_PAIRS[0], 'FIRST')).toBe(`p1${MEMORY_CARD_SUFFIX.FIRST}`)
    expect(memoryCardIdOf(MEMORY_PAIRS[0], 'SECOND')).toBe(`p1${MEMORY_CARD_SUFFIX.SECOND}`)
  })
  it('produces distinct ids per face', () => {
    expect(memoryCardIdOf(MEMORY_PAIRS[0], 'FIRST')).not.toBe(
      memoryCardIdOf(MEMORY_PAIRS[0], 'SECOND'),
    )
  })
})

describe('countMemoryProgress', () => {
  const fullyMatched = {
    'p1-1': MEMORY_MATCHED,
    'p1-2': MEMORY_MATCHED,
    'p2-1': MEMORY_MATCHED,
    'p2-2': MEMORY_MATCHED,
  }

  it('counts all pairs when every card is matched', () => {
    expect(countMemoryProgress(MEMORY_PAIRS, fullyMatched)).toEqual({
      matched: 2,
      total: 2,
      complete: true,
    })
  })
  it('does not count a pair whose SECOND card is still flipped', () => {
    const partial = { 'p1-1': MEMORY_MATCHED, 'p1-2': MEMORY_MATCHED, 'p2-1': 'flipped' }
    expect(countMemoryProgress(MEMORY_PAIRS, partial)).toEqual({
      matched: 1,
      total: 2,
      complete: false,
    })
  })
  it('reports zero for an empty answer', () => {
    expect(countMemoryProgress(MEMORY_PAIRS, {})).toEqual({
      matched: 0,
      total: 2,
      complete: false,
    })
  })
  it('never marks complete with no pairs', () => {
    expect(countMemoryProgress([], {}).complete).toBe(false)
  })
})
