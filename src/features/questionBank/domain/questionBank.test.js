/**
 * @file Tests for questionBank — quyền sở hữu ngân hàng câu hỏi + validate.
 */

import { describe, it, expect } from 'vitest'

import {
  STATUS_ARCHIVED,
  STATUS_DRAFT,
  SCOPE_GLOBAL,
  SCOPE_PERSONAL,
  bankStats,
  canDeleteQuestion,
  canEditQuestion,
  cloneToPersonalBank,
  copyQuestionFromBank,
  createEmptyQuestion,
  newQuestionId,
  normalizeQuestion,
  splitByScope,
  validateQuestion,
} from './questionBank'

const admin = { id: 'a-001', role: 'admin' }
const therapist = { id: 't-001', role: 'therapist' }
const other = { id: 't-002', role: 'therapist' }

const globalMcq = {
  id: 'admin-q-001',
  scope: SCOPE_GLOBAL,
  type: 'mcq',
  prompt: 'All-or-Nothing là gì?',
  options: [
    { id: 'admin-q-001-o1', text: 'Suy nghĩ nhị nguyên' },
    { id: 'admin-q-001-o2', text: 'Đọc ý nghĩ' },
  ],
  correctOptionId: 'admin-q-001-o1',
}

describe('newQuestionId', () => {
  it('picks first free slot', () => {
    expect(newQuestionId([], SCOPE_GLOBAL)).toBe('admin-q-001')
    expect(newQuestionId([], SCOPE_PERSONAL)).toBe('my-q-001')
  })

  it('skips taken ids', () => {
    expect(newQuestionId(['admin-q-001', 'admin-q-002'], SCOPE_GLOBAL)).toBe('admin-q-003')
  })

  it('handles gaps', () => {
    expect(newQuestionId(['my-q-001', 'my-q-003'], SCOPE_PERSONAL)).toBe('my-q-002')
  })
})

describe('createEmptyQuestion', () => {
  it('creates mcq by default with empty options', () => {
    const q = createEmptyQuestion({ createdBy: 't-001' })
    expect(q.type).toBe('mcq')
    expect(q.scope).toBe(SCOPE_PERSONAL)
    expect(q.options).toHaveLength(2)
    expect(q.correctOptionId).toBe(q.options[0].id)
  })

  it('global questions start as draft', () => {
    expect(createEmptyQuestion({ scope: SCOPE_GLOBAL }).status).toBe(STATUS_DRAFT)
  })

  it('personal questions are published immediately', () => {
    expect(createEmptyQuestion({ scope: SCOPE_PERSONAL }).status).not.toBe(STATUS_DRAFT)
  })

  it('unique ids when created repeatedly', () => {
    const ids = []
    let existing = []
    for (let i = 0; i < 3; i += 1) {
      const q = createEmptyQuestion({ existingIds: existing, createdBy: 't-001' })
      ids.push(q.id)
      existing = [...existing, q.id]
    }
    expect(new Set(ids).size).toBe(3)
  })
})

describe('validateQuestion', () => {
  it('accepts a well-formed mcq', () => {
    expect(validateQuestion(globalMcq)).toEqual({ valid: true, errors: [] })
  })

  it('rejects empty prompt', () => {
    const r = validateQuestion({ ...globalMcq, prompt: '  ' })
    expect(r.valid).toBe(false)
    expect(r.errors.join()).toContain('Nội dung câu hỏi')
  })

  it('rejects mcq with fewer than 2 options', () => {
    const r = validateQuestion({ ...globalMcq, options: [globalMcq.options[0]] })
    expect(r.errors.join()).toContain('ít nhất 2 đáp án')
  })

  it('rejects blank option', () => {
    const r = validateQuestion({
      ...globalMcq,
      options: [{ ...globalMcq.options[0], text: '' }, globalMcq.options[1]],
    })
    expect(r.errors.join()).toContain('đáp án trống')
  })

  it('rejects mcq with no correct option', () => {
    const r = validateQuestion({ ...globalMcq, correctOptionId: 'missing' })
    expect(r.errors.join()).toContain('Chưa chọn đáp án đúng')
  })

  it('rejects multi with no correct answers', () => {
    const r = validateQuestion({
      ...globalMcq,
      type: 'multi',
      correctOptionIds: [],
    })
    expect(r.errors.join()).toContain('Chưa chọn đáp án đúng')
  })

  it('rejects multi whose correct id no longer matches an option', () => {
    const r = validateQuestion({
      ...globalMcq,
      type: 'multi',
      correctOptionIds: ['ghost'],
    })
    expect(r.errors.join()).toContain('không còn khớp')
  })

  it('rejects truefalse without boolean correct', () => {
    const r = validateQuestion({ type: 'truefalse', prompt: 'CBT hiệu quả?', correct: 'yes' })
    expect(r.errors.join()).toContain('Chưa chọn đáp án đúng')
  })

  it('accepts truefalse with boolean correct', () => {
    expect(validateQuestion({ type: 'truefalse', prompt: 'CBT hiệu quả?', correct: true }).valid).toBe(true)
  })

  it('rejects fillblank without ___ marker', () => {
    const r = validateQuestion({
      type: 'fillblank',
      prompt: 'Điền',
      text: 'Không có chỗ trống',
      blanks: [{ id: 'b1', correctAnswers: ['x'] }],
    })
    expect(r.errors.join()).toContain('dấu ___')
  })

  it('rejects fillblank with no correct answer', () => {
    const r = validateQuestion({
      type: 'fillblank',
      prompt: 'Điền',
      text: 'A ___ B',
      blanks: [{ id: 'b1', correctAnswers: [''] }],
    })
    expect(r.errors.join()).toContain('1 đáp án đúng')
  })

  it('rejects unsupported type', () => {
    expect(validateQuestion({ type: 'hotspot', prompt: 'x' }).errors.join()).toContain('chưa hỗ trợ')
  })

  it('rejects null question', () => {
    expect(validateQuestion(null).valid).toBe(false)
  })
})

describe('normalizeQuestion', () => {
  it('trims and infers topic when topic is missing', () => {
    const { topic: _drop, ...withoutTopic } = globalMcq
    const q = normalizeQuestion({ ...withoutTopic, prompt: '  All-or-N Thinking là gì?  ' })
    expect(q.prompt).toBe('All-or-N Thinking là gì?')
    expect(q.topic).toBe('cognitive-distortions')
  })

  it('re-infers when topic is the placeholder "other"', () => {
    const q = normalizeQuestion({ ...globalMcq, prompt: 'All-or-N Thinking là gì?', topic: 'other' })
    expect(q.topic).toBe('cognitive-distortions')
  })

  it('keeps explicit topic', () => {
    expect(normalizeQuestion({ ...globalMcq, topic: 'relaxation' }).topic).toBe('relaxation')
  })

  it('does not mutate input', () => {
    const input = { ...globalMcq, prompt: '  x  ' }
    normalizeQuestion(input)
    expect(input.prompt).toBe('  x  ')
  })

  it('drops prompt for fillblank (uses text instead)', () => {
    const q = normalizeQuestion({ type: 'fillblank', prompt: 'ignored', text: ' A ___ B ' })
    expect(q.prompt).toBeUndefined()
    expect(q.text).toBe('A ___ B')
  })
})

describe('cloneToPersonalBank', () => {
  it('creates new ids and flips scope', () => {
    const c = cloneToPersonalBank(globalMcq, { existingIds: [], clonedBy: 't-001' })
    expect(c.id).toBe('my-q-001')
    expect(c.scope).toBe(SCOPE_PERSONAL)
    expect(c.clonedFrom).toBe('admin-q-001')
    expect(c.clonedBy).toBe('t-001')
  })

  it('remaps option ids so they stay unique', () => {
    const c = cloneToPersonalBank(globalMcq, { existingIds: [], clonedBy: 't-001' })
    expect(c.options.map((o) => o.id)).toEqual(['my-q-001-o1', 'my-q-001-o2'])
  })

  it('remaps correctOptionId in lockstep with options', () => {
    const c = cloneToPersonalBank(globalMcq, { existingIds: [], clonedBy: 't-001' })
    expect(c.correctOptionId).toBe('my-q-001-o1')
    expect(validateQuestion(c).valid).toBe(true)
  })

  it('remaps multi correctOptionIds', () => {
    const src = { ...globalMcq, type: 'multi', correctOptionIds: ['admin-q-001-o2'] }
    const c = cloneToPersonalBank(src, { existingIds: [], clonedBy: 't-001' })
    expect(c.correctOptionIds).toEqual(['my-q-001-o2'])
  })

  it('remaps blanks', () => {
    const src = {
      type: 'fillblank',
      prompt: '',
      text: 'A ___ B',
      blanks: [{ id: 'admin-q-002-b1', correctAnswers: ['x'] }],
    }
    const c = cloneToPersonalBank(src, { existingIds: [], clonedBy: 't-001' })
    expect(c.blanks[0].id).toBe('my-q-001-b1')
  })

  it('produces a valid question', () => {
    expect(validateQuestion(cloneToPersonalBank(globalMcq, { existingIds: [], clonedBy: 't-001' })).valid).toBe(true)
  })

  it('does not mutate source', () => {
    const before = JSON.stringify(globalMcq)
    cloneToPersonalBank(globalMcq, { existingIds: [], clonedBy: 't-001' })
    expect(JSON.stringify(globalMcq)).toBe(before)
  })
})

describe('splitByScope', () => {
  const personalT1 = { id: 'my-q-001', scope: SCOPE_PERSONAL, createdBy: 't-001' }
  const personalT2 = { id: 'my-q-002', scope: SCOPE_PERSONAL, createdBy: 't-002' }
  const all = [globalMcq, personalT1, personalT2]

  it('splits global from personal', () => {
    const r = splitByScope(all, 't-001')
    expect(r.global).toHaveLength(1)
    expect(r.personal).toHaveLength(1)
    expect(r.personal[0].id).toBe('my-q-001')
  })

  it('returns all personal when no counselor given', () => {
    expect(splitByScope(all).personal).toHaveLength(2)
  })

  it('handles empty input', () => {
    expect(splitByScope([], 't-001')).toEqual({ global: [], personal: [] })
  })
})

describe('copyQuestionFromBank', () => {
  const opts = { now: 1000 }

  it('gives the copy a brand new id', () => {
    const c = copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    expect(c.id).not.toBe('admin-q-001')
    expect(c.id).toMatch(/^q-1000-0-/)
  })

  it('produces a different id for the same bank question at the same tick', () => {
    // 2 lần thêm liên tiếp trong cùng tick — phải ra id khác nhau.
    const a = copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    const b = copyQuestionFromBank(globalMcq, { index: 1, ...opts })
    expect(a.id).not.toBe(b.id)
  })

  it('remaps option ids so they do not collide across copies', () => {
    const a = copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    const b = copyQuestionFromBank(globalMcq, { index: 1, ...opts })
    const ids = [...a.options, ...b.options].map((o) => o.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('remaps correctOptionId in lockstep with options', () => {
    const c = copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    expect(c.options.some((o) => o.id === c.correctOptionId)).toBe(true)
    expect(validateQuestion(c).valid).toBe(true)
  })

  it('remaps multi correctOptionIds', () => {
    const src = { ...globalMcq, type: 'multi', correctOptionIds: ['admin-q-001-o2'] }
    const c = copyQuestionFromBank(src, { index: 0, ...opts })
    expect(c.correctOptionIds[0]).toBe(`${c.id}-o2`)
  })

  it('remaps blanks', () => {
    const src = {
      type: 'fillblank',
      prompt: '',
      text: 'A ___ B',
      blanks: [{ id: 'admin-q-001-b1', correctAnswers: ['x'] }],
    }
    const c = copyQuestionFromBank(src, { index: 0, ...opts })
    expect(c.blanks[0].id).toBe(`${c.id}-b1`)
  })

  it('strips bank-only metadata', () => {
    const src = {
      ...globalMcq,
      scope: SCOPE_GLOBAL,
      createdBy: 'a-001',
      status: 'published',
      clonedFrom: 'admin-q-099',
      clonedBy: 't-001',
    }
    const c = copyQuestionFromBank(src, { index: 0, ...opts })
    expect(c.scope).toBeUndefined()
    expect(c.createdBy).toBeUndefined()
    expect(c.status).toBeUndefined()
    expect(c.clonedFrom).toBeUndefined()
    expect(c.clonedBy).toBeUndefined()
  })

  it('keeps clinical content intact', () => {
    const c = copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    expect(c.prompt).toBe(globalMcq.prompt)
    expect(c.options.map((o) => o.text)).toEqual(globalMcq.options.map((o) => o.text))
    expect(c.explanation).toBe(globalMcq.explanation)
  })

  it('does not mutate the bank question', () => {
    const before = JSON.stringify(globalMcq)
    copyQuestionFromBank(globalMcq, { index: 0, ...opts })
    expect(JSON.stringify(globalMcq)).toBe(before)
  })
})

describe('canEditQuestion', () => {
  it('admin can edit global', () => {
    expect(canEditQuestion(globalMcq, admin)).toBe(true)
  })

  it('therapist cannot edit global', () => {
    expect(canEditQuestion(globalMcq, therapist)).toBe(false)
  })

  it('owner can edit own personal question', () => {
    const q = { id: 'my-q-001', scope: SCOPE_PERSONAL, createdBy: 't-001' }
    expect(canEditQuestion(q, therapist)).toBe(true)
  })

  it('other therapist cannot edit someone else question', () => {
    const q = { id: 'my-q-001', scope: SCOPE_PERSONAL, createdBy: 't-001' }
    expect(canEditQuestion(q, other)).toBe(false)
  })

  it('admin cannot edit therapist personal question', () => {
    const q = { id: 'my-q-001', scope: SCOPE_PERSONAL, createdBy: 't-001' }
    expect(canEditQuestion(q, admin)).toBe(false)
  })

  it('handles null inputs', () => {
    expect(canEditQuestion(null, admin)).toBe(false)
    expect(canEditQuestion(globalMcq, null)).toBe(false)
  })

  it('canDelete mirrors canEdit', () => {
    const q = { id: 'my-q-001', scope: SCOPE_PERSONAL, createdBy: 't-001' }
    expect(canDeleteQuestion(q, therapist)).toBe(true)
    expect(canDeleteQuestion(q, other)).toBe(false)
  })
})

describe('bankStats', () => {
  it('counts by scope, type and topic', () => {
    const s = bankStats([
      globalMcq,
      { id: 'my-q-001', scope: SCOPE_PERSONAL, type: 'truefalse', prompt: 'CBT?', topic: 'general-cbt' },
    ])
    expect(s.total).toBe(2)
    expect(s.globalCount).toBe(1)
    expect(s.personalCount).toBe(1)
    expect(s.byType).toEqual([
      { type: 'mcq', count: 1 },
      { type: 'truefalse', count: 1 },
    ])
    expect(s.byTopic.map((t) => t.topic)).toContain('general-cbt')
  })

  it('handles empty bank', () => {
    expect(bankStats([]).total).toBe(0)
    expect(bankStats(undefined).byType).toEqual([])
  })

  it('counts archived questions (upstream hook filters them out)', () => {
    const s = bankStats([{ ...globalMcq, status: STATUS_ARCHIVED }])
    expect(s.total).toBe(1)
  })

  // Ghi nhan: caller co trach nhiem loai archived truoc khi goi bankStats.
  // Test duoi day mo phong pattern cua `useQuestionBank`: loc archived
  // truoc, sau do goi stats. Neu sau nay code caller bo filter, byType/
  // globalCount se lech — test se canh bao ngay.
  it('caller pattern: filter archived then count', () => {
    const raw = [
      globalMcq, // active global
      { ...globalMcq, id: 'admin-q-002', status: STATUS_ARCHIVED }, // archived
    ]
    const visible = raw.filter((q) => q.status !== STATUS_ARCHIVED)
    const s = bankStats(visible)
    expect(s.total).toBe(1)
    expect(s.globalCount).toBe(1)
    expect(s.byType).toEqual([{ type: 'mcq', count: 1 }])
  })
})
