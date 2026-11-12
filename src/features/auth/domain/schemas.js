import { z } from 'zod'

/**
 * @file Auth domain schemas (Zod). Single source of truth cho validation
 * ở cả client form (react-hook-form) và server contract (khi có BE).
 */

/**
 * Quy tắc mật khẩu phải khớp CHÍNH XÁC với BE
 * (`api-cbt-portal-client/src/modules/auth/presentation/schemas.ts`).
 * Lệch nhau sẽ khiến người dùng điền mật khẩu hợp lệ theo form rồi bị API
 * trả 422 — lỗi rất khó hiểu vì form không báo gì.
 */
const passwordSchema = z
  .string()
  .min(8, 'Mật khẩu tối thiểu 8 ký tự')
  .max(72, 'Mật khẩu tối đa 72 ký tự')
  .regex(/[a-z]/, 'Mật khẩu phải có chữ thường')
  .regex(/[A-Z]/, 'Mật khẩu phải có chữ hoa')
  .regex(/[0-9]/, 'Mật khẩu phải có chữ số')

export const loginSchema = z.object({
  email: z.string().min(1, 'Vui lòng nhập email').email('Email không hợp lệ'),
  // Đăng nhập không siết độ phức tạp: BE cũng chỉ yêu cầu khác rỗng ở đây,
  // nên form không được chặn trước một mật khẩu cũ đã tồn tại trong DB.
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
})

export const registerSchema = z
  .object({
    fullName: z.string().min(2, 'Họ tên tối thiểu 2 ký tự').max(80, 'Họ tên tối đa 80 ký tự'),
    /**
     * Biệt danh — BẮT BUỘC.
     *
     * Đây là tên duy nhất bên đối diện (client ↔ therapist) thấy. Có thể trùng
     * với người khác — mã định danh (`@xxx`) do server cấp sẽ phân biệt.
     */
    nickname: z
      .string()
      .trim()
      .min(2, 'Biệt danh tối thiểu 2 ký tự')
      .max(100, 'Biệt danh tối đa 100 ký tự'),
    email: z.string().min(1, 'Vui lòng nhập email').email('Email không hợp lệ'),
    // BE chỉ cho tự đăng ký client | therapist (supervisor/admin qua seed).
    role: z.enum(['client', 'therapist'], {
      errorMap: () => ({ message: 'Vui lòng chọn vai trò' }),
    }),
    specialty: z.string().max(120).optional(),
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })

/** @typedef {z.infer<typeof loginSchema>} LoginInput */
/** @typedef {z.infer<typeof registerSchema>} RegisterInput */
