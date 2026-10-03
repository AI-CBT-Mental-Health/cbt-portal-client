import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { UserPlus, Mail, Lock, User as UserIcon, Briefcase } from 'lucide-react'

import {
  Alert,
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from '@/components/ui'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'
import { getCurrentUser } from '@/data/mockAuth'

import { registerSchema } from '../domain/schemas'
import { useRegister } from '../data/useRegister'

/**
 * @file RegisterPage — với design soul mới: gradient brand, icon inputs.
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
    watch,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      role: 'client',
      specialty: '',
      password: '',
      confirmPassword: '',
    },
  })

  const role = watch('role')

  if (currentUser) {
    return <Navigate to={ROLE_HOME_PATH[currentUser.role] || '/'} replace />
  }

  return (
    <>
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand">
          <UserPlus className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Đăng ký tài khoản</CardTitle>
        <CardDescription>Tham gia CBT Portal để bắt đầu hành trình chăm sóc sức khỏe tinh thần</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={handleSubmit((data) => {
            const { confirmPassword, ...payload } = data
            register.mutate(payload)
          })}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="fullName">Họ và tên</Label>
            <div className="relative">
              <UserIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="fullName"
                autoComplete="name"
                placeholder="Nguyễn Văn A"
                aria-invalid={!!errors.fullName}
                className="pl-10"
                {...formRegister('fullName')}
              />
            </div>
            {errors.fullName && (
              <p className="text-sm text-red-600" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@cbt.vn"
                aria-invalid={!!errors.email}
                className="pl-10"
                {...formRegister('email')}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Vai trò</Label>
            <Select id="role" {...formRegister('role')}>
              <option value="client">Thân chủ (tìm kiếm hỗ trợ)</option>
              <option value="therapist">Tham vấn viên (cung cấp dịch vụ)</option>
            </Select>
            {errors.role && (
              <p className="text-sm text-red-600" role="alert">
                {errors.role.message}
              </p>
            )}
          </div>

          {role === 'therapist' && (
            <div className="space-y-2">
              <Label htmlFor="specialty">Chuyên môn</Label>
              <div className="relative">
                <Briefcase className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
                <Input
                  id="specialty"
                  placeholder="Trầm cảm, Lo âu, CBT..."
                  className="pl-10"
                  {...formRegister('specialty')}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.password}
                className="pl-10"
                {...formRegister('password')}
              />
            </div>
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword}
                className="pl-10"
                {...formRegister('confirmPassword')}
              />
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-red-600" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {register.error && (
            <Alert variant="error" role="alert">
              {register.error.message}
            </Alert>
          )}

          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting || register.isPending}>
            {register.isPending ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </Button>

          <p className="text-center text-sm text-[var(--color-muted)]">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-semibold text-brand-600 hover:underline">
              Đăng nhập
            </Link>
          </p>
        </form>
      </CardContent>
    </>
  )
}
