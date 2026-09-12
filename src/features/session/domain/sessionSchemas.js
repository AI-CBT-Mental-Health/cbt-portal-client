import { z } from 'zod'

/**
 * Zod schema cho intake form (bước đầu của 1 phiên CBT).
 * Dùng để validate cả client form lẫn (sau này) parse response BE.
 */
export const intakeSchema = z.object({
  moodScore: z.coerce.number().min(1).max(10),
  concerns: z.string().min(10, 'Mô tả ít nhất 10 ký tự'),
  sleepHours: z.coerce.number().min(0).max(24),
  hasSuicidalThoughts: z.boolean().default(false),
})
