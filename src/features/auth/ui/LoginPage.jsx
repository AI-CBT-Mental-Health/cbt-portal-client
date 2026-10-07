import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LogIn, Mail, Lock } from 'lucide-react'

import {
  Alert,
  Button,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from '@/components/ui'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'
import { getCurrentUser } from '@/data/mockAuth'

import { loginSchema } from '../domain/schemas'
import { useLogin } from '../data/useLogin'

const DEMO_ACCOUNTS = [
  // Phai khop voi BE seed: api-cbt-portal-client/src/database/seeds/run-seeds.ts
  // (4 tai khoan demo namespace `demo.` de tranh xung dot UNIQUE email
  // voi counselor `t-001` da dung `therapist@cbt.vn` trong counselors.json).
  { role: 'Client', email: 'demo.client@cbt.vn' },
  { role: 'Therapist', email: 'demo.therapist@cbt.vn' },
  { role: 'Supervisor', email: 'demo.supervisor@cbt.vn' },
  { role: 'Admin', email: 'demo.admin@cbt.vn' },
]

/**
 * @file LoginPage — với design soul mới: gradient brand, demo accounts grid.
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
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (currentUser) {
    return <Navigate to={ROLE_HOME_PATH[currentUser.role] || '/'} replace />
  }

  return (
    <>
      <CardHeader className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-eduwell text-white shadow-glow-brand">
          <LogIn className="h-6 w-6" />
        </div>
        <CardTitle className="text-2xl">Đăng nhập</CardTitle>
        <CardDescription>Chào mừng bạn quay lại với CBT Portal</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((data) => login.mutate(data))} className="space-y-4" noValidate>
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
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Mật khẩu</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••"
                aria-invalid={!!errors.password}
                className="pl-10"
                {...register('password')}
              />
            </div>
            {errors.password && (
              <p className="text-sm text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          {login.error && (
            <Alert variant="error" role="alert">
              {login.error.message}
            </Alert>
          )}

          <Button type="submit" variant="brand" size="lg" className="w-full" disabled={isSubmitting || login.isPending}>
            {login.isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>

          <p className="text-center text-sm text-[var(--color-muted)]">
            Chưa có tài khoản?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:underline">
              Đăng ký ngay
            </Link>
          </p>
        </form>

        {/* Demo accounts */}
        <div className="mt-6 rounded-lg border border-dashed border-brand-300 bg-brand-50/40 p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-brand-700">
            Tài khoản demo (mật khẩu: 123456)
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => setValue('email', acc.email)}
                className="group rounded-md border border-brand-200 bg-white px-2 py-1.5 text-left text-xs transition-all duration-200 hover:border-brand-400 hover:shadow-sm"
              >
                <div className="font-semibold text-brand-700 group-hover:text-brand-800">
                  {acc.role}
                </div>
                <div className="truncate text-[var(--color-muted)]">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </>
  )
}
