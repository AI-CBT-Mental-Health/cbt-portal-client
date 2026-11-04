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

import { apiBaseUrl } from '@/core/config/env'
import { httpClient } from '@/core/http/httpClient'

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
 * Số lần gọi tối đa cho 1 tác vụ AI.
 *
 * Provider thỉnh thoảng trả HTTP 200 kèm `result: null` (model "câm" dù đã
 * tính token) — đo thực tế ~45% ở `kimi-k3` với `/thought-records/coach`.
 * Gọi lại một lần đưa tỉ lệ hỏng xuống ~20%, rẻ hơn nhiều so với việc bắt
 * người dùng tự soạn nhận xét.
 */
const AI_MAX_ATTEMPTS = 2

/** Delay giữa 2 lần gọi (ms) — tránh dồn dập vào rate limit của BE. */
const AI_RETRY_DELAY_MS = 600

/**
 * Ngân sách thời gian cho cả chuỗi retry (ms).
 *
 * BE đã retry nội bộ (tối đa 50s/lần gọi), nên nếu lần đầu đã dùng gần hết
 * ngân sách thì gọi lại chỉ kéo dài trạng thái "AI đang soạn..." vô ích —
 * thà báo lỗi để người dùng tự quyết định.
 */
const AI_TOTAL_BUDGET_MS = 75_000

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Gọi 1 endpoint AI, thử lại khi rỗng/lỗi tạm thời.
 *
 * `call` phải trả về `result | null`. Chỉ retry khi kết quả null hoặc throw,
 * và chỉ khi còn đủ ngân sách thời gian cho một lần gọi nữa.
 *
 * @template T
 * @param {() => Promise<T | null>} call
 * @returns {Promise<T | null>}
 */
async function withRetry(call) {
  const deadline = Date.now() + AI_TOTAL_BUDGET_MS
  let lastResult = null
  for (let attempt = 1; attempt <= AI_MAX_ATTEMPTS; attempt += 1) {
    try {
      const result = await call()
      if (result) return result
      lastResult = result
    } catch {
      lastResult = null
    }
    if (attempt >= AI_MAX_ATTEMPTS) break
    if (Date.now() + AI_RETRY_DELAY_MS >= deadline) break
    await wait(AI_RETRY_DELAY_MS)
  }
  return lastResult
}

/**
 * POST `/ai/crisis/detect` — semantic crisis classification.
 *
 * @param {string} text
 * @param {{ phq9Score?: number }} [context]
 * @returns {Promise<CrisisLlmResult | null>}
 */
export async function detectCrisisLlm(text, context = {}) {
  if (!text || !text.trim()) return null
  // KHÔNG retry: đây là đường dẫn an toàn (crisis). Chậm 1 nhịp retry làm
  // chậm phản hồi khẩn cấp — caller đã có keyword detector local fallback.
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
  return withRetry(async () => {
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
  })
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
  return withRetry(async () => {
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
  })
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
  return withRetry(async () => {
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
  })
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
  return withRetry(async () => {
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
  })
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
  return withRetry(async () => {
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
  })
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
