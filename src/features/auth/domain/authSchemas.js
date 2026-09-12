import { z } from 'zod'

/**
 * Zod schema cho login form.
 * Dùng chung cho FE form validation và để mô tả "shape" payload gửi lên BE.
 */
export const loginSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
})

export const registerSchema = z.object({
  email: z.string().email('Email không hợp lệ'),
  password: z.string().min(6, 'Mật khẩu tối thiểu 6 ký tự'),
  fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự'),
  role: z.enum(['user', 'therapist']).default('user'),
})
