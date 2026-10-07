/**
 * AI TanStack Query hooks — gọi qua `core/ai/aiClient`.
 *
 * Tất cả mutation đều trả `null` khi BE fail/timeout → caller tự quyết
 * định fallback (keyword detector, regex matcher, v.v).
 */

import { useMutation } from '@tanstack/react-query'

import {
  analyzeChatLlm,
  coachThoughtRecord,
  detectCrisisLlm,
  draftSoapNoteLlm,
  generateQuizLlm,
  getAiStatus,
  suggestMatchingLlm,
} from '@/core/ai/aiClient'

/**
 * Phát hiện crisis bằng LLM (semantic). Trả null nếu BE fail → caller
 * fallback `detectCrisis` keyword local.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   severity: 'none'|'low'|'medium'|'high',
 *   riskLevel: number,
 *   flaggedTerms: string[],
 *   recommendation: string,
 *   actions: string[],
 * } | null>}
 */
export function useAiCrisisDetect() {
  return useMutation({
    mutationFn: (/** @type {{ text: string, phq9Score?: number }} */ input) =>
      detectCrisisLlm(input.text, { phq9Score: input.phq9Score }),
  })
}

/**
 * Phân tích chat message: sentiment + distortions + empathic reply.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   sentiment: string,
 *   distortions: string[],
 *   suggestedFrameworks: string[],
 *   empathicReply: string,
 * } | null>}
 */
export function useAiChatAnalyze() {
  return useMutation({
    mutationFn: (/** @type {{ text: string, history?: Array<{role: string, content: string}> }} */ input) =>
      analyzeChatLlm(input.text, input.history ?? []),
  })
}

/**
 * Coach thought record: gợi ý distortions + balanced thought.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   distortions: Array<{type: string, confidence: number, reason: string}>,
 *   socraticQuestions: string[],
 *   balancedThought: string,
 *   reframingPrompt: string,
 * } | null>}
 */
export function useAiThoughtCoach() {
  return useMutation({
    mutationFn: (/** @type {{ automaticThoughts: string, emotions?: string[], situation?: string }} */ input) =>
      coachThoughtRecord(input.automaticThoughts, {
        emotions: input.emotions,
        situation: input.situation,
      }),
  })
}

/**
 * Matching: từ intake text → specialty/population + rationale.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   suggestedSpecialties: string[],
 *   suggestedPopulations: string[],
 *   crisisCompetenceRequired: boolean,
 *   matchRationale: string,
 * } | null>}
 */
export function useAiMatching() {
  return useMutation({
    mutationFn: (/** @type {{ intakeText: string, phq9Score?: number, ageGroup?: string, crisisFlag?: boolean }} */ input) =>
      suggestMatchingLlm(input.intakeText, {
        phq9Score: input.phq9Score,
        ageGroup: input.ageGroup,
        crisisFlag: input.crisisFlag,
      }),
  })
}

/**
 * SOAP note draft — counselor-only.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   subjective: string,
 *   objective: string,
 *   assessment: string,
 *   plan: string,
 *   homeworkSuggestions: string[],
 * } | null>}
 */
export function useAiSoapDraft() {
  return useMutation({
    mutationFn: (/** @type {{ transcript: string, agenda?: string[], clientHistory?: string }} */ input) =>
      draftSoapNoteLlm(input.transcript, {
        agenda: input.agenda,
        clientHistory: input.clientHistory,
      }),
  })
}

/**
 * Quiz generation — counselor-only.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult<{
 *   questions: Array<{type: string, content: string, options?: Array, correctAnswer?: string, explanation: string}>,
 * } | null>}
 */
export function useAiQuizGen() {
  return useMutation({
    mutationFn: (/** @type {{ topic: string, questionTypes?: string[], count?: number, difficulty?: 'easy'|'medium'|'hard' }} */ input) =>
      generateQuizLlm(input.topic, {
        questionTypes: input.questionTypes,
        count: input.count,
        difficulty: input.difficulty,
      }),
  })
}

/**
 * AI status (staff-only) — quota + cost trong tháng.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{
 *   costMonthVnd: number,
 *   callCount: number,
 * }>}
 */
export function useAiStatus() {
  return useMutation({
    mutationFn: () => getAiStatus(),
  })
}