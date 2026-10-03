import { Card, CardContent } from '@/components/ui'

/**
 * @file AdminDashboardPage.
 */
export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <div className="grid gap-4 md:grid-cols-4">
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Người dùng</div><div className="mt-1 text-2xl font-bold">1,240</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Tham vấn viên</div><div className="mt-1 text-2xl font-bold">86</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Phiên/tháng</div><div className="mt-1 text-2xl font-bold">2,580</div></CardContent></Card>
        <Card><CardContent className="p-5"><div className="text-sm text-[var(--color-muted)]">Cảnh báo</div><div className="mt-1 text-2xl font-bold">5</div></CardContent></Card>
      </div>
    </div>
  )
}