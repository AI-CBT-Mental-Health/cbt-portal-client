/**
 * AI client — wrapper gọi BE AI endpoints qua `httpClient`.
 *
 * FE KHÔNG gọi trực tiếp Vilao AI:
 * - Giữ API key bí mật ở BE.
 * - BE audit + cost tracking tập trung.
 * - BE rate-limit / clinical limit.
 *
 * Mọi function trả về `result | null` — null = AI không trả lời / fail,
 * caller fallback về heuristic local (keyword crisisDetector, etc).
 */

import { httpClient } from '@/core/http/httpClient'
import { apiBaseUrl } from '@/core/config/env'

/**
 * @typedef {'none'|'low'|'medium'|'high'} CrisisSeverity
 */

/**
 * @typedef {Object} CrisisLlmResult
 * @property {CrisisSeverity} severity
 * @property {number} riskLevel (0-100)
 * @property {string[]} flaggedTerms
 * @property {string} recommendation
 * @property {string[]} actions
 */

/**
 * @typedef {Object} ChatAnalyzeResult
 * @property {'positive'|'neutral'|'negative'|'anxious'|'depressed'} sentiment
 * @property {string[]} distortions
 * @property {string[]} suggestedFrameworks
 * @property {string} empathicReply
 */

/**
 * @typedef {Object} ThoughtCoachResult
 * @property {Array<{type: string, confidence: number, reason: string}>} distortions
 * @property {string[]} socraticQuestions
 * @property {string} balancedThought
 * @property {string} reframingPrompt
 */

/**
 * @typedef {Object} MatchingSuggestion
 * @property {string[]} suggestedSpecialties
 * @property {string[]} suggestedPopulations
 * @property {boolean} crisisCompetenceRequired
 * @property {string} matchRationale
 */

/**
 * @typedef {Object} SoapDraft
 * @property {string} subjective
 * @property {string} objective
 * @property {string} assessment
 * @property {string} plan
 * @property {string[]} homeworkSuggestions
 */

/**
 * @typedef {Object} QuizGenResult
 * @property {Array<{type: string, content: string, options?: Array, correctAnswer?: string, explanation: string}>} questions
 */

/**
 * Generic envelope trả về từ BE: `{ result: T | null }`.
 * @template T
 * @typedef {{ result: T | null }} AiResponse
 */

const AI_PATH = `${apiBaseUrl}/ai`

/**
 * POST `/ai/crisis/detect` — semantic crisis classification.
 *
 * @param {string} text
 * @param {{ phq9Score?: number }} [context]
 * @returns {Promise<CrisisLlmResult | null>}
 */
export async function detectCrisisLlm(text, context = {}) {
  if (!text || !text.trim()) return null
  try {
    const body = await httpClient.post(`${AI_PATH}/crisis/detect`, {
      text,
      phq9Score: context.phq9Score,
    })
    return body?.result ?? null
  } catch {
    // 5xx/timeout/429 → caller fallback sang keyword detector local.
    return null
  }
}

/**
 * POST `/ai/chat/analyze` — sentiment + distortions + empathic reply.
 *
 * @param {string} text
 * @param {Array<{role: 'user'|'assistant', content: string}>} [history]
 * @returns {Promise<ChatAnalyzeResult | null>}
 */
export async function analyzeChatLlm(text, history = []) {
  if (!text || !text.trim()) return null
  try {
    // httpClient response interceptor đã unwrap `resp.data` 1 lần (xem core/http/httpClient.js)
    // nên giá trị trả về đã là body JSON. Endpoint AI trả `{ result: T | null }`.
    const body = await httpClient.post(`${AI_PATH}/chat/analyze`, {
      text,
      conversationHistory: history,
    })
    return body?.result ?? null
  } catch {
    return null
  }
}

/**
 * POST `/ai/thought-records/coach` — distortion + balanced thought.
 *
 * @param {string} automaticThoughts
 * @param {{ emotions?: string[], situation?: string }} [opts]
 * @returns {Promise<ThoughtCoachResult | null>}
 */
export async function coachThoughtRecord(automaticThoughts, opts = {}) {
  if (!automaticThoughts || !automaticThoughts.trim()) return null
  try {
    const body = await httpClient.post(`${AI_PATH}/thought-records/coach`, {
      automaticThoughts,
      emotions: opts.emotions ?? [],
      situation: opts.situation ?? '',
    })
    return body?.result ?? null
  } catch {
    return null
  }
}

/**
 * POST `/ai/matching/suggest` — specialty/population + rationale từ intake.
 *
 * @param {string} intakeText
 * @param {{ phq9Score?: number, ageGroup?: string, crisisFlag?: boolean }} [opts]
 * @returns {Promise<MatchingSuggestion | null>}
 */
export async function suggestMatchingLlm(intakeText, opts = {}) {
  if (!intakeText || !intakeText.trim()) return null
  try {
    const body = await httpClient.post(`${AI_PATH}/matching/suggest`, {
      intakeText,
      phq9Score: opts.phq9Score,
      ageGroup: opts.ageGroup,
      crisisFlag: opts.crisisFlag,
    })
    return body?.result ?? null
  } catch {
    return null
  }
}

/**
 * POST `/ai/soap-note/draft` — counselor-only SOAP draft.
 *
 * @param {string} transcript
 * @param {{ agenda?: string[], clientHistory?: string }} [opts]
 * @returns {Promise<SoapDraft | null>}
 */
export async function draftSoapNoteLlm(transcript, opts = {}) {
  if (!transcript || !transcript.trim()) return null
  try {
    const body = await httpClient.post(`${AI_PATH}/soap-note/draft`, {
      transcript,
      agenda: opts.agenda ?? [],
      clientHistory: opts.clientHistory ?? '',
    })
    return body?.result ?? null
  } catch {
    return null
  }
}

/**
 * POST `/ai/quiz/generate` — counselor-only quiz generation.
 *
 * @param {string} topic
 * @param {{ questionTypes?: string[], count?: number, difficulty?: 'easy'|'medium'|'hard' }} [opts]
 * @returns {Promise<QuizGenResult | null>}
 */
export async function generateQuizLlm(topic, opts = {}) {
  if (!topic || !topic.trim()) return null
  try {
    const body = await httpClient.post(`${AI_PATH}/quiz/generate`, {
      topic,
      questionTypes: opts.questionTypes ?? ['mcq'],
      count: opts.count ?? 5,
      difficulty: opts.difficulty ?? 'medium',
    })
    return body?.result ?? null
  } catch {
    return null
  }
}

/**
 * GET `/ai/status` — staff-only quota/cost.
 *
 * @returns {Promise<{ costMonthVnd: number, callCount: number } | null>}
 */
export async function getAiStatus() {
  try {
    const body = await httpClient.get(`${AI_PATH}/status`)
    return body ?? null
  } catch {
    return null
  }
}