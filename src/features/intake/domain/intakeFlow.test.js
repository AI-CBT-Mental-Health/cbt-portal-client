import { describe, expect, it } from 'vitest'

import {
  buildIntakeContext,
  buildSubmitPayload,
  canProceed,
  createInitialIntake,
  isCrisisResult,
} from './intakeFlow'

import { PHQ9_QUESTIONS } from '@/features/phq9/domain/scoring'

const withPatch = (patch) => ({ ...createInitialIntake(), ...patch })

describe('canProceed', () => {
  it('bước 1 cần đồng ý', () => {
    expect(canProceed(1, createInitialIntake())).toBe(false)
    expect(canProceed(1, withPatch({ consent: true }))).toBe(true)
  })

  it('bước 2 cần trả lời đủ PHQ-9', () => {
    const partial = Object.fromEntries(PHQ9_QUESTIONS.slice(1).map((q) => [q.id, 0]))
    const full = Object.fromEntries(PHQ9_QUESTIONS.map((q) => [q.id, 0]))
    expect(canProceed(2, withPatch({ phqAnswers: partial }))).toBe(false)
    expect(canProceed(2, withPatch({ phqAnswers: full }))).toBe(true)
  })

  it('bước 3 và 4 bỏ qua khoảng trắng', () => {
    expect(canProceed(3, withPatch({ intakeText: '   ' }))).toBe(false)
    expect(canProceed(3, withPatch({ intakeText: 'mệt' }))).toBe(true)
    expect(canProceed(4, withPatch({ goals: { broadGoal: ' ', operationalGoals: [] } }))).toBe(
      false,
    )
    expect(canProceed(4, withPatch({ goals: { broadGoal: 'ngủ', operationalGoals: [] } }))).toBe(
      true,
    )
  })

  it('bước 5 cần động lực và thời gian', () => {
    const base = { motivation: 0, timeCommitment: '', socialSupport: 0 }
    expect(canProceed(5, withPatch({ suitability: { ...base, motivation: 33 } }))).toBe(false)
    expect(
      canProceed(
        5,
        withPatch({ suitability: { ...base, motivation: 33, timeCommitment: 'weekly' } }),
      ),
    ).toBe(true)
  })

  it('bước không tồn tại thì không cho đi tiếp', () => {
    expect(canProceed(6, createInitialIntake())).toBe(false)
  })
})

describe('isCrisisResult', () => {
  it('chặn khi có cờ crisis hoặc điểm từ 15', () => {
    expect(isCrisisResult({ crisis: true, score: 3 })).toBe(true)
    expect(isCrisisResult({ crisis: false, score: 15 })).toBe(true)
  })

  it('cho qua khi an toàn hoặc thiếu kết quả', () => {
    expect(isCrisisResult({ crisis: false, score: 14 })).toBe(false)
    expect(isCrisisResult(null)).toBe(false)
    expect(isCrisisResult({})).toBe(false)
  })
})

describe('buildSubmitPayload', () => {
  it('gộp lifestyle và suitability thành chuỗi nhiều dòng', () => {
    const data = withPatch({
      phqAnswers: { q1: 1 },
      intakeText: 'text',
      lifestyle: { sleep: 'good', exercise: '', socialSupport: 'weak' },
      goals: { broadGoal: 'goal', operationalGoals: ['A', 'B'] },
      suitability: { motivation: 66, timeCommitment: 'weekly', socialSupport: 33 },
    })
    expect(buildSubmitPayload(data)).toEqual({
      answers: { q1: 1 },
      intakeText: 'text',
      broadGoal: 'goal',
      operationalGoals: 'A\nB',
      lifestyle: 'Ngủ: good\nHỗ trợ xã hội: weak',
      suitability: 'Động lực: 66/5\nThời gian: weekly\nHỗ trợ xã hội: 33/5',
    })
  })

  it('lifestyle rỗng thì gửi null', () => {
    expect(buildSubmitPayload(createInitialIntake()).lifestyle).toBeNull()
  })
})

describe('buildIntakeContext', () => {
  it('giữ phqResult và các trường hiển thị', () => {
    const data = withPatch({ intakeText: 'x' })
    const ctx = buildIntakeContext(data, { score: 4 })
    expect(ctx.phqResult).toEqual({ score: 4 })
    expect(ctx.intakeText).toBe('x')
    expect(ctx.goals).toBe(data.goals)
  })
})
