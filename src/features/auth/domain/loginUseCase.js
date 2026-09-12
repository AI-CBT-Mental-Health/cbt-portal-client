/**
 * Use-case thuần: validate credentials trước khi gọi BE.
 * Quy tắc: domain layer KHÔNG gọi http/axios. Chỉ validate input.
 */
import { loginSchema } from './authSchemas'

/**
 * @param {unknown} credentials
 * @returns {{email:string, password:string}}
 * @throws {import('zod').ZodError}
 */
export function validateLoginUseCase(credentials) {
  return loginSchema.parse(credentials)
}
