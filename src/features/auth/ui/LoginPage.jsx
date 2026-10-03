import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { Button, CardContent, CardDescription, CardHeader, CardTitle, Input, Label } from '@/components/ui'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'
import { getCurrentUser } from '@/data/mockAuth'

import { loginSchema } from '../domain/schemas'
import { useLogin } from '../data/useLogin'

/**
 * @file LoginPage — Phase 1 React port. Thay thế public/login.html.
 * react-hook-form + zod + shadcn-style Card.
 */
export function LoginPage() {
  const navigate = useNavigate()
  const currentUser = getCurrentUser()
  const login = useLogin({
    onSuccess: (user) => navigate(ROLE_HOME_PATH[user.role] || '/', { replace: true }),
  })

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  // Nếu đã đăng nhập, redirect về home của role
  if (currentUser) {
    return <Navigate to={ROLE_HOME_PATH[currentUser.role] || '/'} replace />
  }

  return (
    <>
      <CardHeader>
        <CardTitle>Đăng nhập</CardTitle>
        <CardDescription>
          Demo accounts: client@cbt.vn · therapist@cbt.vn · supervisor@cbt.vn · admin@cbt.vn (password bất kỳ)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((data) => login.mutate(data))} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@cbt.vn"
              aria-invalid={!!errors.email}
              {...register('email')}
            />
            {errors.email && (
              <p className="text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••"
              aria-invalid={!!errors.password}
              {...register('password')}
            />
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          {login.error && (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">
              {login.error.message}
            </p>
          )}

          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting || login.isPending}>
            {login.isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>

          <p className="text-center text-sm text-[var(--color-muted)]">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-medium text-[var(--color-brand-600)] hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </form>
      </CardContent>
    </>
  )
}