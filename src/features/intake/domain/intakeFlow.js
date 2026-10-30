import { PHQ9_QUESTIONS } from '@/features/phq9/domain/scoring'

export const TOTAL_STEPS = 5

/** Step metadata: `title` is the short name shown in the progress label. */
export const STEPS = [
  { key: 'consent', title: 'Mở đầu' },
  { key: 'phq9', title: 'Lắng nghe' },
  { key: 'story', title: 'Câu chuyện' },
  { key: 'goals', title: 'Hướng đi' },
  { key: 'suitability', title: 'Khả năng' },
]

export function createInitialIntake() {
  return {
    consent: false,
    phqAnswers: {},
    intakeText: '',
    lifestyle: { sleep: '', exercise: '', socialSupport: '' },
    goals: { broadGoal: '', operationalGoals: [] },
    suitability: { motivation: 0, timeCommitment: '', socialSupport: 0 },
  }
}

/**
 * Whether the user may leave `step` (1-based) with the data entered so far.
 * @param {number} step
 * @param {ReturnType<typeof createInitialIntake>} data
 */
export function canProceed(step, data) {
  switch (step) {
    case 1:
      return data.consent
    case 2:
      return PHQ9_QUESTIONS.every((q) => data.phqAnswers[q.id] !== undefined)
    case 3:
      return data.intakeText.trim().length > 0
    case 4:
      return data.goals.broadGoal.trim().length > 0
    case 5:
      return data.suitability.motivation > 0 && Boolean(data.suitability.timeCommitment)
    default:
      return false
  }
}

/**
 * Hard-block rule: a saved PHQ-9 result that flags crisis (item 9 > 0) or has a
 * score of 15+ sends the user to crisis support instead of the next step.
 * @param {{ crisis?: boolean, score?: number } | null | undefined} result
 */
export function isCrisisResult(result) {
  return Boolean(result?.crisis) || (result?.score ?? 0) >= 15
}

const joinLines = (lines) => lines.filter(Boolean).join('\n')

/** Body for `POST /intake` (the `client_intakes` row the matcher reads). */
export function buildSubmitPayload(data) {
  const { lifestyle, goals, suitability } = data
  return {
    answers: data.phqAnswers,
    intakeText: data.intakeText,
    broadGoal: goals.broadGoal,
    operationalGoals: goals.operationalGoals?.join('\n') ?? null,
    lifestyle:
      joinLines([
        lifestyle.sleep && `Ngủ: ${lifestyle.sleep}`,
        lifestyle.exercise && `Vận động: ${lifestyle.exercise}`,
        lifestyle.socialSupport && `Hỗ trợ xã hội: ${lifestyle.socialSupport}`,
      ]) || null,
    suitability: joinLines([
      `Động lực: ${suitability.motivation}/5`,
      suitability.timeCommitment && `Thời gian: ${suitability.timeCommitment}`,
      `Hỗ trợ xã hội: ${suitability.socialSupport}/5`,
    ]),
  }
}

/** Display cache handed to the counselors page; the server row stays the source of truth. */
export function buildIntakeContext(data, phqResult) {
  return {
    phqResult,
    intakeText: data.intakeText,
    goals: data.goals,
    suitability: data.suitability,
  }
}
