import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { Button, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'
import { getCurrentUser } from '@/data/mockAuth'

import { registerSchema } from '../domain/schemas'
import { useRegister } from '../data/useRegister'

/**
 * @file RegisterPage — Phase 1 React port. Thay thế public/register.html.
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
      <CardHeader>
        <CardTitle>Đăng ký tài khoản</CardTitle>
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
            <Input id="fullName" autoComplete="name" placeholder="Nguyễn Văn A" aria-invalid={!!errors.fullName} {...formRegister('fullName')} />
            {errors.fullName && (
              <p className="text-sm text-red-600" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" placeholder="you@cbt.vn" aria-invalid={!!errors.email} {...formRegister('email')} />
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
              <Input id="specialty" placeholder="Trầm cảm, Lo âu, CBT..." {...formRegister('specialty')} />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...formRegister('password')} />
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Xác nhận mật khẩu</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" aria-invalid={!!errors.confirmPassword} {...formRegister('confirmPassword')} />
            {errors.confirmPassword && (
              <p className="text-sm text-red-600" role="alert">
                {errors.confirmPassword.message}
              </p>
            )}
          </div>

          {register.error && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">
              {register.error.message}
            </p>
          )}

          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting || register.isPending}>
            {register.isPending ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </Button>

          <p className="text-center text-sm text-[var(--color-muted)]">
            Đã có tài khoản?{' '}
            <Link to="/login" className="font-medium text-[var(--color-brand-600)] hover:underline">
              Đăng nhập
            </Link>
          </p>
        </form>
      </CardContent>
    </>
  )
}