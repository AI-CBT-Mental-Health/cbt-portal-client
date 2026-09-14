/**
 * Use-case thuần: validate intake data trước khi gọi BE.
 *
 * Quy tắc: domain layer KHÔNG gọi http/axios. Chỉ validate input.
 * Throws ZodError nếu validation fails.
 */
import { demographicsSchema, phq9Schema } from './matchingSchemas'

/**
 * @typedef {Object} ValidatedIntake
 * @property {{
 *   gender: 'male'|'female'|'other',
 *   dateOfBirth: string,
 *   symptomDurationMonths: number
 * }} demographics
 * @property {Array<{questionId: number, value: 0|1|2|3}>} phq9Answers
 * @property {'male'|'female'|'any'} preferredGender
 */

/**
 * Validate demographics data.
 * @param {unknown} data - Raw data từ form
 * @returns {ValidatedIntake['demographics']}
 * @throws {import('zod').ZodError}
 */
export function validateDemographics(data) {
  return demographicsSchema.parse(data)
}

/**
 * Validate PHQ-9 answers.
 * @param {unknown} answers - Raw answers từ form
 * @returns {ValidatedIntake['phq9Answers']}
 * @throws {import('zod').ZodError}
 */
export function validatePhq9Answers(answers) {
  return phq9Schema.parse({ answers })
}

/**
 * Validate toàn bộ intake (demographics + PHQ-9).
 * @param {unknown} data - Raw data từ form
 * @returns {ValidatedIntake}
 * @throws {import('zod').ZodError}
 */
export function validateIntakeUseCase(data) {
  const demographics = demographicsSchema.parse(data.demographics)
  const phq9Result = phq9Schema.parse({ answers: data.phq9Answers })

  return {
    demographics,
    phq9Answers: phq9Result.answers,
    preferredGender: data.preferredGender ?? 'any',
  }
}
