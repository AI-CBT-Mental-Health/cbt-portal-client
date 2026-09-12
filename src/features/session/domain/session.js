// Domain entity THUẦN — không import axios, không import React.
// Quy tắc: file trong domain/ chỉ được import từ "zod", "dayjs", hoặc core/lib thuần.

/**
 * @typedef {Object} Session
 * @property {string} id
 * @property {'intake' | 'active' | 'awaiting_review' | 'closed'} status
 * @property {string} userId
 * @property {string|null} therapistId
 * @property {string} createdAt
 * @property {string} updatedAt
 * @property {Message[]} messages
 */

/**
 * @typedef {Object} Message
 * @property {string} id
 * @property {'user' | 'therapist' | 'ai'} author
 * @property {string} content
 * @property {string} createdAt
 * @property {AiAnalysis|null} analysis
 */

/**
 * @typedef {Object} AiAnalysis
 * @property {string[]} cognitiveDistortions
 * @property {string[]} emotions
 * @property {number} riskScore
 * @property {string[]} cbtSuggestions
 */

export const SessionStatus = Object.freeze({
  INTAKE: 'intake',
  ACTIVE: 'active',
  AWAITING_REVIEW: 'awaiting_review',
  CLOSED: 'closed',
})

/**
 * Factory tạo Session rỗng (cho UI khởi tạo form).
 * @param {Partial<Session>=} overrides
 * @returns {Session}
 */
export function createEmptySession(overrides = {}) {
  const now = new Date().toISOString()
  return {
    id: '',
    status: SessionStatus.INTAKE,
    userId: '',
    therapistId: null,
    createdAt: now,
    updatedAt: now,
    messages: [],
    ...overrides,
  }
}
