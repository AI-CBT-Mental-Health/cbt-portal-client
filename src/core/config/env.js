/**
 * @file Env đã được validate bằng Zod ngay khi app boot. Crash sớm nếu thiếu
 * config quan trọng (VD: VITE_API_BASE_URL không phải URL hợp lệ).
 *
 * Lưu ý: `import.meta.env` trong Vite chỉ chứa các biến prefix `VITE_`.
 * Khi thêm biến mới -> thêm vào `EnvSchema` ở đây + `.env.example`.
 */
import { z } from 'zod'

const EnvSchema = z.object({
  VITE_API_BASE_URL: z.string().url().default('http://localhost:8000/api'),
  VITE_APP_NAME: z.string().default('CBT Portal'),
})

/** @type {z.infer<typeof EnvSchema>} */
export const env = EnvSchema.parse(import.meta.env)
