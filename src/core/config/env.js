/**
 * @file Environment configuration. Validate .env tại startup bằng Zod để
 * fail-fast thay vì để undefined env trượt qua và crash ở runtime.
 */
import { z } from 'zod'

const envSchema = z.object({
  MODE: z.enum(['development', 'production', 'test']).default('development'),
  VITE_API_URL: z.string().url().optional(),
  VITE_USE_MOCK: z
    .union([z.literal('true'), z.literal('false')])
    .optional()
    .transform((v) => v !== 'false'),
  VITE_FIREBASE_API_KEY: z.string().optional(),
  VITE_FIREBASE_AUTH_DOMAIN: z.string().optional(),
  VITE_FIREBASE_PROJECT_ID: z.string().optional(),
})

/** @type {z.infer<typeof envSchema>} */
export const env = envSchema.parse(import.meta.env)

/** Quick flags */
export const isDev = env.MODE === 'development'
export const isProd = env.MODE === 'production'
export const useMock = env.VITE_USE_MOCK ?? true