/**
 * @file quizGrader.test.js — unit tests for 14 question type checkers + gradeQuiz.
 * Target coverage: ≥ 80% of features/quiz/domain/quizGrader.js
 */

import { describe, expect, it } from 'vitest'

import { MEMORY_MATCHED, memoryCardIdOf, rightIdOf } from './matchingAnswer'
import { checkAnswer, gradeQuiz, getCorrectAnswer, validateQuiz } from './quizGrader'
import { emptyQuestion, QUIZ_TYPES } from './quizSchema'

/* ============================================================
 * Sample fixtures
 * ============================================================ */

const MCQ_Q = {
  id: 'q1',
  type: 'mcq',
  prompt: '2+2=?',
  points: 1,
  options: [
    { id: 'a', text: '3' },
    { id: 'b', text: '4' },
    { id: 'c', text: '5' },
  ],
  correctOptionId: 'b',
}

const MULTI_Q = {
  id: 'q2',
  type: 'multi',
  prompt: 'Chọn các số chẵn:',
  points: 2,
  options: [
    { id: 'a', text: '1' },
    { id: 'b', text: '2' },
    { id: 'c', text: '3' },
    { id: 'd', text: '4' },
  ],
  correctOptionIds: ['b', 'd'],
}

const TF_Q = {
  id: 'q3',
  type: 'truefalse',
  prompt: 'Trời hôm nay nắng?',
  points: 1,
  correct: true,
}

const MATCHING_Q = {
  id: 'q4',
  type: 'matching',
  prompt: 'Nối nghề với dụng cụ:',
  points: 2,
  pairs: [
    { id: 'p1', left: 'Bác sĩ', right: 'Ống nghe' },
    { id: 'p2', left: 'Giáo viên', right: 'Phấn' },
  ],
}

const FILLBLANK_Q = {
  id: 'q5',
  type: 'fillblank',
  prompt: 'Điền từ:',
  points: 2,
  text: 'Con ___ chó ___ nhà',
  blanks: [
    { id: 'b1', correctAnswers: ['mèo', 'chó'], caseSensitive: false },
    { id: 'b2', correctAnswers: ['ngoan'], caseSensitive: false },
  ],
}

const ORDERING_Q = {
  id: 'q6',
  type: 'ordering',
  prompt: 'Sắp xếp theo thứ tự:',
  points: 1,
  items: [
    { id: 'i1', text: 'Một' },
    { id: 'i2', text: 'Hai' },
    { id: 'i3', text: 'Ba' },
  ],
  correctOrder: ['i1', 'i2', 'i3'],
}

const WORDBANK_Q = {
  id: 'q7',
  type: 'wordbank',
  prompt: 'Điền: ___ ___',
  points: 1,
  text: 'Tôi ___ ___ học',
  wordPool: ['đi', 'nhà', 'trường'],
  correctSequence: ['đi', 'nhà'],
}

const FLASHCARD_Q = {
  id: 'q8',
  type: 'flashcard',
  prompt: 'Học thuộc',
  points: 1,
  front: 'CBT',
  back: 'Cognitive Behavioral Therapy',
}

const HOTSPOT_Q = {
  id: 'q9',
  type: 'hotspot',
  prompt: 'Click vào khuôn mặt',
  points: 1,
  image: '/test.jpg',
  hotspots: [
    { id: 'h1', label: 'Mặt', x: 10, y: 10, w: 30, h: 30 },
    { id: 'h2', label: 'Tay', x: 50, y: 50, w: 20, h: 20 },
  ],
  correctHotspotIds: ['h1'],
}

const LIKERT_Q = {
  id: 'q10',
  type: 'likert',
  prompt: 'Bạn thấy thế nào?',
  points: 1,
  scale: ['Rất tệ', 'Tệ', 'Bình thường', 'Tốt', 'Rất tốt'],
}

const AUDIO_Q = {
  id: 'q11',
  type: 'audio',
  prompt: 'Nghe và trả lời',
  points: 1,
  audio: '/test.mp3',
  answerType: 'mcq',
  answer: {
    type: 'mcq',
    options: [
      { id: 'a', text: 'A' },
      { id: 'b', text: 'B' },
    ],
    correctOptionId: 'a',
  },
}

const VIDEO_Q = {
  id: 'q12',
  type: 'video',
  prompt: 'Xem và trả lời',
  points: 1,
  video: '/test.mp4',
  answerType: 'truefalse',
  answer: { type: 'truefalse', correct: false },
}

const MEMORY_Q = {
  id: 'q13',
  type: 'memory',
  prompt: 'Ghép cặp',
  points: 1,
  pairs: [
    { id: 'p1', face1: 'Chó', face2: 'Dog' },
    { id: 'p2', face1: 'Mèo', face2: 'Cat' },
  ],
  gridSize: '2x2',
}

const WHEEL_Q = {
  id: 'q14',
  type: 'wheel',
  prompt: 'Quay số',
  points: 1,
  segments: [
    { id: 's1', text: 'A', color: '#dc8cdb' },
    { id: 's2', text: 'B', color: '#f6bf9f' },
  ],
}

/* ============================================================
 * Per-type tests
 * ============================================================ */

describe('MCQ', () => {
  it('correct answer returns true', () => {
    expect(checkAnswer(MCQ_Q, 'b')).toBe(true)
  })
  it('wrong answer returns false', () => {
    expect(checkAnswer(MCQ_Q, 'a')).toBe(false)
  })
  it('undefined answer returns false', () => {
    expect(checkAnswer(MCQ_Q, undefined)).toBe(false)
  })
  it('getCorrectAnswer returns option object', () => {
    expect(getCorrectAnswer(MCQ_Q)).toEqual({ id: 'b', text: '4' })
  })
})

describe('Multi-select', () => {
  it('correct full set returns true', () => {
    expect(checkAnswer(MULTI_Q, ['b', 'd'])).toBe(true)
  })
  it('partial set returns false', () => {
    expect(checkAnswer(MULTI_Q, ['b'])).toBe(false)
  })
  it('extra option returns false', () => {
    expect(checkAnswer(MULTI_Q, ['b', 'd', 'a'])).toBe(false)
  })
  it('order does not matter', () => {
    expect(checkAnswer(MULTI_Q, ['d', 'b'])).toBe(true)
  })
  it('non-array returns false', () => {
    expect(checkAnswer(MULTI_Q, 'b')).toBe(false)
  })
})

describe('True/False', () => {
  it('true matches true', () => {
    expect(checkAnswer(TF_Q, true)).toBe(true)
  })
  it('false does not match', () => {
    expect(checkAnswer(TF_Q, false)).toBe(false)
  })
  it('getCorrectAnswer returns boolean', () => {
    expect(getCorrectAnswer(TF_Q)).toBe(true)
  })
})

describe('Matching', () => {
  it('correct mapping (right id has ::right suffix) returns true', () => {
    expect(checkAnswer(MATCHING_Q, { p1: 'p1::right', p2: 'p2::right' })).toBe(true)
  })
  it('swapped mapping returns false', () => {
    expect(checkAnswer(MATCHING_Q, { p1: 'p2::right', p2: 'p1::right' })).toBe(false)
  })
  it('missing pair returns false', () => {
    expect(checkAnswer(MATCHING_Q, { p1: 'p1::right' })).toBe(false)
  })
  it('legacy self-mapping (old buggy format) is now REJECTED', () => {
    // Bug P0: player cũ ghi { p1: 'p1' } vì dùng chung id 2 vế → luôn "đúng".
    expect(checkAnswer(MATCHING_Q, { p1: 'p1', p2: 'p2' })).toBe(false)
  })
  it('unrelated answer returns false', () => {
    expect(checkAnswer(MATCHING_Q, null)).toBe(false)
    expect(checkAnswer(MATCHING_Q, 'p1::right')).toBe(false)
  })
  it('rightIdOf is consistent with the accepted format', () => {
    expect(rightIdOf(MATCHING_Q.pairs[0])).toBe('p1::right')
  })
})

describe('FillBlank', () => {
  it('correct answers (case insensitive) returns true', () => {
    expect(checkAnswer(FILLBLANK_Q, { b1: 'chó', b2: 'ngoan' })).toBe(true)
  })
  it('case insensitive default', () => {
    expect(checkAnswer(FILLBLANK_Q, { b1: 'CHÓ', b2: 'NGOAN' })).toBe(true)
  })
  it('wrong answer returns false', () => {
    expect(checkAnswer(FILLBLANK_Q, { b1: 'sai', b2: 'ngoan' })).toBe(false)
  })
  it('empty answer returns false', () => {
    expect(checkAnswer(FILLBLANK_Q, { b1: '', b2: 'ngoan' })).toBe(false)
  })
  it('multiple accepted variants', () => {
    expect(checkAnswer(FILLBLANK_Q, { b1: 'mèo', b2: 'ngoan' })).toBe(true)
  })
})

describe('Ordering', () => {
  it('correct order returns true', () => {
    expect(checkAnswer(ORDERING_Q, ['i1', 'i2', 'i3'])).toBe(true)
  })
  it('wrong order returns false', () => {
    expect(checkAnswer(ORDERING_Q, ['i3', 'i2', 'i1'])).toBe(false)
  })
  it('partial returns false', () => {
    expect(checkAnswer(ORDERING_Q, ['i1', 'i2'])).toBe(false)
  })
})

describe('WordBank', () => {
  it('correct sequence returns true', () => {
    expect(checkAnswer(WORDBANK_Q, ['đi', 'nhà'])).toBe(true)
  })
  it('wrong order returns false', () => {
    expect(checkAnswer(WORDBANK_Q, ['nhà', 'đi'])).toBe(false)
  })
})

describe('Flashcard (self-assessed)', () => {
  it('always true', () => {
    expect(checkAnswer(FLASHCARD_Q, null)).toBe(true)
    expect(checkAnswer(FLASHCARD_Q, 'whatever')).toBe(true)
  })
  it('getCorrectAnswer returns both faces', () => {
    expect(getCorrectAnswer(FLASHCARD_Q)).toEqual({ front: 'CBT', back: 'Cognitive Behavioral Therapy' })
  })
})

describe('Hotspot', () => {
  it('correct hotspot returns true', () => {
    expect(checkAnswer(HOTSPOT_Q, ['h1'])).toBe(true)
  })
  it('wrong hotspot returns false', () => {
    expect(checkAnswer(HOTSPOT_Q, ['h2'])).toBe(false)
  })
  it('empty returns false', () => {
    expect(checkAnswer(HOTSPOT_Q, [])).toBe(false)
  })
})

describe('Likert (self-reported)', () => {
  it('always true', () => {
    expect(checkAnswer(LIKERT_Q, 2)).toBe(true)
    expect(checkAnswer(LIKERT_Q, 'Tốt')).toBe(true)
  })
  it('getCorrectAnswer returns scale', () => {
    expect(getCorrectAnswer(LIKERT_Q)).toEqual([
      'Rất tệ',
      'Tệ',
      'Bình thường',
      'Tốt',
      'Rất tốt',
    ])
  })
})

describe('Audio', () => {
  it('delegates to embedded MCQ', () => {
    expect(checkAnswer(AUDIO_Q, 'a')).toBe(true)
    expect(checkAnswer(AUDIO_Q, 'b')).toBe(false)
  })
  it('missing answer returns true (no correct defined)', () => {
    const noAnswer = { ...AUDIO_Q, answer: null }
    expect(checkAnswer(noAnswer, 'a')).toBe(true)
  })
})

describe('Video', () => {
  it('delegates to embedded truefalse', () => {
    expect(checkAnswer(VIDEO_Q, false)).toBe(true)
    expect(checkAnswer(VIDEO_Q, true)).toBe(false)
  })
})

describe('Memory game', () => {
  it('all pairs matched on BOTH cards returns true', () => {
    expect(
      checkAnswer(MEMORY_Q, {
        'p1-1': MEMORY_MATCHED,
        'p1-2': MEMORY_MATCHED,
        'p2-1': MEMORY_MATCHED,
        'p2-2': MEMORY_MATCHED,
      }),
    ).toBe(true)
  })
  it('only FIRST card marked matched returns false', () => {
    expect(
      checkAnswer(MEMORY_Q, {
        [memoryCardIdOf(MEMORY_Q.pairs[0], 'FIRST')]: MEMORY_MATCHED,
        [memoryCardIdOf(MEMORY_Q.pairs[0], 'SECOND')]: MEMORY_MATCHED,
        [memoryCardIdOf(MEMORY_Q.pairs[1], 'FIRST')]: MEMORY_MATCHED,
      }),
    ).toBe(false)
  })
  it('legacy format { p1: p1 } is now REJECTED', () => {
    // Bug P0: player ghi { 'p1-1': 'matched' } còn grader đọc ans['p1'].
    expect(checkAnswer(MEMORY_Q, { p1: 'p1', p2: 'p2' })).toBe(false)
  })
  it('flipped-but-not-matched returns false', () => {
    expect(checkAnswer(MEMORY_Q, { 'p1-1': 'flipped' })).toBe(false)
  })
  it('unrelated answer returns false', () => {
    expect(checkAnswer(MEMORY_Q, null)).toBe(false)
  })
})

describe('Wheel (random)', () => {
  it('always true', () => {
    expect(checkAnswer(WHEEL_Q, 's1')).toBe(true)
    expect(checkAnswer(WHEEL_Q, null)).toBe(true)
  })
  it('getCorrectAnswer returns segments', () => {
    expect(getCorrectAnswer(WHEEL_Q)).toHaveLength(2)
  })
})

/* ============================================================
 * gradeQuiz tests
 * ============================================================ */

describe('gradeQuiz', () => {
  it('computes total score correctly', () => {
    const qs = [MCQ_Q, TF_Q, ORDERING_Q]
    const answers = { q1: 'b', q3: true, q6: ['i1', 'i2', 'i3'] }
    const result = gradeQuiz(qs, answers)
    expect(result.score).toBe(3) // 1+1+1
    expect(result.total).toBe(3)
    expect(result.percent).toBe(100)
    expect(result.passed).toBe(true)
  })

  it('handles partial correct', () => {
    const qs = [MCQ_Q, TF_Q, ORDERING_Q]
    const answers = { q1: 'a', q3: true, q6: ['i1', 'i2', 'i3'] } // MCQ wrong
    const result = gradeQuiz(qs, answers)
    expect(result.score).toBe(2)
    expect(result.percent).toBe(67) // 2/3
    expect(result.passed).toBe(false) // 67 < 70
  })

  it('respects passingScore option', () => {
    const qs = [MCQ_Q]
    const answers = { q1: 'a' } // wrong
    const result = gradeQuiz(qs, answers, { passingScore: 0 })
    expect(result.percent).toBe(0)
    expect(result.passed).toBe(true) // passingScore 0
  })

  it('respects custom points', () => {
    const qs = [MULTI_Q, MCQ_Q] // 2+1 = 3 points
    const answers = { q2: ['b', 'd'], q1: 'b' } // all correct
    const result = gradeQuiz(qs, answers)
    expect(result.score).toBe(3)
    expect(result.total).toBe(3)
  })

  it('returns perQuestion detail', () => {
    const qs = [MCQ_Q, TF_Q]
    const answers = { q1: 'b', q3: false }
    const result = gradeQuiz(qs, answers)
    expect(result.perQuestion).toHaveLength(2)
    expect(result.perQuestion[0].isCorrect).toBe(true)
    expect(result.perQuestion[1].isCorrect).toBe(false)
    expect(result.perQuestion[0].earned).toBe(1)
    expect(result.perQuestion[0].correctAnswer).toEqual({ id: 'b', text: '4' })
  })

  it('handles empty questions array', () => {
    const result = gradeQuiz([], {})
    expect(result.score).toBe(0)
    expect(result.total).toBe(0)
    expect(result.percent).toBe(0)
    expect(result.passed).toBe(false)
  })

  it('handles missing answers', () => {
    const result = gradeQuiz([MCQ_Q, TF_Q], {})
    expect(result.score).toBe(0)
    expect(result.percent).toBe(0)
  })
})

/* ============================================================
 * Validate quiz
 * ============================================================ */

describe('validateQuiz', () => {
  it('valid quiz passes', () => {
    const quiz = {
      id: 'q1',
      title: 'Test',
      questions: [MCQ_Q, TF_Q],
    }
    const result = validateQuiz(quiz)
    expect(result.success).toBe(true)
  })

  it('missing prompt fails', () => {
    const quiz = {
      id: 'q1',
      title: 'Test',
      questions: [{ ...MCQ_Q, prompt: '' }],
    }
    const result = validateQuiz(quiz)
    expect(result.success).toBe(false)
  })

  it('unknown type fails', () => {
    const quiz = {
      id: 'q1',
      title: 'Test',
      questions: [{ ...MCQ_Q, type: 'unknown' }],
    }
    const result = validateQuiz(quiz)
    expect(result.success).toBe(false)
  })
})

/* ============================================================
 * emptyQuestion factory
 * ============================================================ */

describe('emptyQuestion', () => {
  it.each(QUIZ_TYPES)('creates empty %s question', (type) => {
    const q = emptyQuestion(type, 0)
    expect(q.type).toBe(type)
    expect(q.id).toBeTruthy()
    expect(q.points).toBe(1)
  })

  it('unknown type throws', () => {
    expect(() => emptyQuestion('unknown', 0)).toThrow()
  })
})
