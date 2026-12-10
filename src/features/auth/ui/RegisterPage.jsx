import { zodResolver } from '@hookform/resolvers/zod'
import { AtSign, Briefcase, Lock, Mail, UserPlus, User as UserIcon } from 'lucide-react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useRegister } from '../data/useRegister'
import { registerSchema } from '../domain/schemas'

import {
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'

/**
 * @file RegisterPage — editorial style 2026-10.
 * - Bỏ icon header gradient + shadow-glow-brand (Bug Tailwind v4).
 * - Heading serif, button slate-900 (đồng nhất Hero + MidCta + Login).
 */
export function RegisterPage() {
  const navigate = useNavigate()
  const currentUser = getCurrentUser()
  const register = useRegister({
    onSuccess: (user) => navigate(ROLE_HOME_PATH[user.role] || '/', { replace: true }),
  })

  const {
    register: formRegister,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      nickname: '',
      email: '',
      role: 'client',
      specialty: '',
      password: '',
      confirmPassword: '',
    },
  })

  // Dùng `useWatch` thay vì `watch('role')`: `watch()` trả về function không
  // memoizable nên React Compiler bỏ qua memoization cho component này
  // (cảnh báo react-hooks/incompatible-library). `useWatch` chỉ subscribe
  // đúng field cần theo dõi.
  const role = useWatch({ control, name: 'role' })

  if (currentUser) {
    return <Navigate to={ROLE_HOME_PATH[currentUser.role] || '/'} replace />
  }

  return (
    <>
      <CardHeader className="space-y-2 p-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white">
          <UserPlus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        </div>
        <CardTitle className="text-[28px] font-medium leading-tight tracking-[-0.01em]">
          Đăng ký tài khoản
        </CardTitle>
        <CardDescription>
          Tham gia MIND để bắt đầu hành trình chăm sóc sức khỏe tinh thần
        </CardDescription>
      </CardHeader>
      <CardContent className="mt-6 p-0">
        <form
          onSubmit={handleSubmit((data) => {
            const { confirmPassword, ...payload } = data
            register.mutate(payload)
          })}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="fullName" required>
              Họ và tên
            </Label>
            <div className="relative">
              <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                aria-invalid={!!errors.fullName}
                className="h-11 pl-10"
                required
                {...formRegister('fullName')}
              />
            </div>
            {errors.fullName && (
              <p className="text-sm text-red-600" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="nickname" required>
              Biệt danh
            </Label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="nickname"
                autoComplete="nickname"
                placeholder="Bông"
                aria-invalid={!!errors.nickname}
                aria-describedby="nickname-hint"
                className="h-11 pl-10"
                required
                {...formRegister('nickname')}
              />
            </div>
            <p id="nickname-hint" className="text-xs text-slate-500">
              Tên hiển thị duy nhất mà bác sĩ (hoặc thân chủ) nhìn thấy. Hệ thống sẽ cấp kèm mã định
              danh riêng để không bị trùng.
            </p>
            {errors.nickname && (
              <p className="text-sm text-red-600" role="alert">
                {errors.nickname.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" required>
              Email
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@cbt.vn"
                aria-invalid={!!errors.email}
                className="h-11 pl-10"
                required
                {...formRegister('email')}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="role" required>
              Vai trò
            </Label>
            <Select
              value={role}
              onValueChange={(v) => setValue('role', v, { shouldValidate: true })}
            >
              <SelectTrigger id="role" className="h-11" required>
                <SelectValue placeholder="Chọn vai trò của bạn" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="client">Thân chủ (tìm kiếm hỗ trợ)</SelectItem>
                <SelectItem value="therapist">Tham vấn viên (cung cấp dịch vụ)</SelectItem>
              </SelectContent>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-600" role="alert">
                {errors.role.message}
              </p>
            )}
          </div>

          {role === 'therapist' && (
            <div className="space-y-1.5">
              <Label htmlFor="specialty">Chuyên môn</Label>
              <div className="relative">
                <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="specialty"
                  placeholder="Trầm cảm, Lo âu, CBT..."
                  className="h-11 pl-10"
                  {...formRegister('specialty')}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="password" required>
              Mật khẩu
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự, có chữ hoa, chữ thường và số"
                aria-invalid={!!errors.password}
                className="h-11 pl-10"
                required
                {...formRegister('password')}
              />
            </div>
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword" required>
              Xác nhận mật khẩu
            </Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                aria-invalid={!!errors.confirmPassword}
                className="h-11 pl-10"
                required
                {...formRegister('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-red-600" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isSubmitting || register.isPending}
            style={{ color: '#ffffff' }}
            className="h-11 w-full rounded-md bg-slate-900 text-[15px] font-bold transition hover:bg-brand-700"
          >
            {register.isPending ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </Button>

          <p className="text-center text-sm text-slate-600">
            Đã có tài khoản?{' '}
            <Link
              to="/login"
              className="font-semibold text-slate-900 underline-offset-2 hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        </form>
      </CardContent>
    </>
  )
}
