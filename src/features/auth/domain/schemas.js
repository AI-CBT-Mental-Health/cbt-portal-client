import { z } from 'zod'

/**
 * @file Auth domain schemas (Zod). Single source of truth cho validation
 * ở cả client form (react-hook-form) và server contract (khi có BE).
 */

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'Vui lòng nhập email')
    .email('Email không hợp lệ'),
  password: z
    .string()
    .min(6, 'Mật khẩu tối thiểu 6 ký tự'),
})

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .min(2, 'Họ tên tối thiểu 2 ký tự')
      .max(80, 'Họ tên tối đa 80 ký tự'),
    email: z
      .string()
      .min(1, 'Vui lòng nhập email')
      .email('Email không hợp lệ'),
    role: z.enum(['client', 'therapist'], {
      errorMap: () => ({ message: 'Vui lòng chọn vai trò' }),
    }),
    specialty: z.string().max(120).optional(),
    password: z
      .string()
      .min(6, 'Mật khẩu tối thiểu 6 ký tự'),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })

/** @typedef {z.infer<typeof loginSchema>} LoginInput */
/** @typedef {z.infer<typeof registerSchema>} RegisterInput */