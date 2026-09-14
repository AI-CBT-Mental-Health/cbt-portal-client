/**
 * Zod schemas cho module Matching.
 * Dùng cho FE form validation và mô tả shape payload gửi lên BE.
 */
import { z } from 'zod'

/**
 * Schema cho thông tin nhân khẩu học.
 * @type {import('zod').ZodObject<{
 *   gender: import('zod').ZodEnum<['male','female','other']>,
 *   dateOfBirth: import('zod').ZodString,
 *   symptomDurationMonths: import('zod').ZodNumber
 * }>}
 */
export const demographicsSchema = z.object({
  gender: z.enum(['male', 'female', 'other'], {
    required_error: 'Vui lòng chọn giới tính',
    invalid_type_error: 'Giới tính không hợp lệ',
  }),
  dateOfBirth: z
    .string()
    .min(1, 'Vui lòng nhập ngày sinh')
    .refine(
      (val) => {
        const date = new Date(val)
        const now = new Date()
        return date instanceof Date && !isNaN(date) && date < now
      },
      { message: 'Ngày sinh không hợp lệ' },
    ),
  symptomDurationMonths: z
    .number({
      required_error: 'Vui lòng chọn thời gian xuất hiện triệu chứng',
      invalid_type_error: 'Thời gian phải là số',
    })
    .min(0, 'Thời gian không thể âm')
    .max(600, 'Thời gian không hợp lệ'),
})

/**
 * Schema cho 1 câu trả lời PHQ-9.
 * 0 = Không, 1 = Vài ngày, 2 = Hơn nửa ngày, 3 = Hầu như mỗi ngày
 */
export const phq9AnswerSchema = z.object({
  questionId: z.number().int().min(1).max(9),
  value: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)], {
    required_error: 'Vui lòng chọn mức độ',
    invalid_type_error: 'Giá trị không hợp lệ',
  }),
})

/**
 * Schema cho toàn bộ PHQ-9 questionnaire.
 * Yêu cầu đủ 9 câu trả lời.
 */
export const phq9Schema = z.object({
  answers: z
    .array(phq9AnswerSchema)
    .length(9, 'Phải trả lời đủ 9 câu hỏi PHQ-9')
    .refine(
      (answers) => {
        // Đảm bảo mỗi questionId từ 1-9 xuất hiện đúng 1 lần
        const ids = answers.map((a) => a.questionId).sort()
        return ids.every((id, idx) => id === idx + 1)
      },
      { message: 'Dữ liệu câu hỏi không hợp lệ' },
    ),
})

/**
 * Schema cho toàn bộ intake (demographics + PHQ-9).
 */
export const intakeSchema = z.object({
  demographics: demographicsSchema,
  phq9Answers: z.array(phq9AnswerSchema).length(9, 'Phải trả lời đủ 9 câu'),
  preferredGender: z.enum(['male', 'female', 'any']).default('any'),
})

/**
 * Schema cho kết quả submit intake (từ BE).
 */
export const intakeResultSchema = z.object({
  intakeId: z.string(),
  severityLevel: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  tags: z.array(z.string()),
  riskFlag: z.boolean(),
})

/**
 * Schema cho 1 therapist profile.
 */
export const therapistProfileSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  specialty: z.array(z.string()),
  expYears: z.number(),
  rating: z.number().min(1).max(5),
  servedAgeGroups: z.array(z.enum(['<18', '18-30', '30-45', '45+'])),
  gender: z.enum(['male', 'female', 'other']),
  bio: z.string().optional(),
  avatarUrl: z.string().url().optional(),
})

/**
 * Schema cho matching factors breakdown.
 */
export const matchingFactorsSchema = z.object({
  specialtyOverlap: z.number().min(0).max(1),
  experienceFit: z.number().min(0).max(1),
  ageCompat: z.number().min(0).max(1),
  genderPref: z.number().min(0).max(1),
  ratingNorm: z.number().min(0).max(1),
})

/**
 * Schema cho 1 therapist match result.
 */
export const therapistMatchSchema = z.object({
  therapist: therapistProfileSchema,
  score: z.number().min(0).max(100).int(),
  breakdown: matchingFactorsSchema,
})

/**
 * Schema cho recommendations result.
 */
export const recommendationsResultSchema = z.object({
  intakeId: z.string(),
  matches: z.array(therapistMatchSchema),
})
