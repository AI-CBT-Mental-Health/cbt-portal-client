import { zodResolver } from '@hookform/resolvers/zod'
import { LogIn, Mail, Lock } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate } from 'react-router-dom'

import { useLogin } from '../data/useLogin'
import { loginSchema } from '../domain/schemas'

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
import { getCurrentUser } from '@/data/mockAuth'
import { ROLE_HOME_PATH } from '@/shared/constants/roles'

const DEMO_ACCOUNTS = [
  // Phai khop voi BE seed: api-cbt-portal-client/src/database/seeds/run-seeds.ts
  // (`demo.` namespace de tranh xung dot UNIQUE email voi counselor `t-001`
  // da dung `therapist@cbt.vn` trong counselors.json).
  { role: 'Client', email: 'demo.client1@cbt.vn' },
  { role: 'Therapist', email: 'demo.counselor@cbt.vn' },
  // Giam sat vien nam trong seed-domain.ts (`seed-supervisor-001`) — khong co
  // trong run-seeds.ts nen email khong mang tien to `demo.`.
  { role: 'Supervisor', email: 'supervisor@cbt.vn' },
  { role: 'Admin', email: 'demo.admin@cbt.vn' },
]

/**
 * @file LoginPage — editorial style 2026-10.
 * - Bỏ icon header gradient `bg-eduwell + shadow-glow-brand` (Bug Tailwind v4).
 * - Bỏ `bg-brand-50/40 border-dashed` box demo → dùng border-b + spacing editorial.
 * - Heading serif, button slate-900 (đồng nhất Hero + MidCta).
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
      <CardHeader className="space-y-2 p-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-900 text-white">
          <LogIn className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
        </div>
        <CardTitle className="text-[28px] font-medium leading-tight tracking-[-0.01em]">
          Đăng nhập
        </CardTitle>
        <CardDescription>Chào mừng bạn quay lại với MIND</CardDescription>
      </CardHeader>
      <CardContent className="mt-6 space-y-5 p-0">
        <form
          onSubmit={handleSubmit((data) => login.mutate(data))}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@cbt.vn"
                aria-invalid={!!errors.email}
                className="h-11 pl-10"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="text-sm text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password">Mật khẩu</Label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••"
                aria-invalid={!!errors.password}
                className="h-11 pl-10"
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

          <Button
            type="submit"
            disabled={isSubmitting || login.isPending}
            style={{ color: '#ffffff' }}
            className="h-11 w-full rounded-md bg-slate-900 text-[15px] font-bold transition hover:bg-brand-700"
          >
            {login.isPending ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </Button>

          <p className="text-center text-sm text-slate-600">
            Chưa có tài khoản?{' '}
            <Link
              to="/register"
              className="font-semibold text-slate-900 underline-offset-2 hover:underline"
            >
              Đăng ký ngay
            </Link>
          </p>
        </form>

        {/* Demo accounts — editorial list */}
        <div className="border-t border-slate-200 pt-5">
          <div className="text-[11px] font-medium text-slate-500">Tài khoản demo</div>
          <div className="mt-1 text-xs text-slate-500">
            Mật khẩu: <span className="font-mono text-slate-700">123456</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-px bg-slate-200">
            {DEMO_ACCOUNTS.map((acc) => (
              <Button
                key={acc.email}
                variant="ghost"
                onClick={() => setValue('email', acc.email)}
                className="group h-auto w-full justify-start rounded-none bg-white p-3 text-left hover:bg-slate-50"
              >
                <span className="block w-full">
                  <span className="block text-xs font-semibold text-slate-900">{acc.role}</span>
                  <span className="mt-0.5 block truncate font-mono text-[11px] text-slate-500 group-hover:text-slate-700">
                    {acc.email}
                  </span>
                </span>
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </>
  )
}
