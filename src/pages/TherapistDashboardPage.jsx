import { Card, CardContent } from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'

/**
 * @file TherapistDashboardPage — replaces public/therapist/dashboard.html.
 */
export function TherapistDashboardPage() {
  const user = getCurrentUser()
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard tham vấn viên</h1>
        <p className="text-[var(--color-muted)]">Chào {user?.fullName}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Khách hàng đang theo dõi</div><div className="mt-1 text-2xl font-bold">12</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Phiên tuần này</div><div className="mt-1 text-2xl font-bold">8</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Bài tập chờ chấm</div><div className="mt-1 text-2xl font-bold">3</div></CardContent></Card>
      </div>
    </div>
  )
}