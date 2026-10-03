import { Card, CardContent } from '@/components/ui'

/**
 * @file SupervisorDashboardPage.
 */
export function SupervisorDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard giám sát</h1>
      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Tham vấn viên đang hoạt động</div><div className="mt-1 text-2xl font-bold">8</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Threads đang theo dõi</div><div className="mt-1 text-2xl font-bold">24</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Cảnh báo</div><div className="mt-1 text-2xl font-bold">3</div></CardContent></Card>
      </div>
    </div>
  )
}