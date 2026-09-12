import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuthStore } from '@/stores/useAuthStore'

/**
 * Landing page (public). Redirect theo role nếu đã login.
 */
export default function HomePage() {
  const { isAuthenticated, user } = useAuthStore()

  if (isAuthenticated) {
    return (
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="mb-4 text-3xl font-semibold">Chào mừng trở lại, {user?.fullName}</h1>
        <Button asChild>
          <Link to={user?.role === 'therapist' ? '/therapist' : '/user'}>
            Vào dashboard
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>CBT Portal</CardTitle>
          <CardDescription>
            Hệ thống hỗ trợ tư vấn sức khỏe tâm thần theo liệu pháp Nhận thức - Hành vi (CBT).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Button asChild>
            <Link to="/login">Đăng nhập</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/register">Đăng ký</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
