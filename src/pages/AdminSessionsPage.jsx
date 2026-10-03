import { Card, CardContent } from '@/components/ui'

/**
 * @file AdminSessionsPage.
 */
export function AdminSessionsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Quản lý phiên</h1>
      <Card><CardContent className="p-5 text-[var(--color-muted)]">Tổng số phiên: 2,580 trong tháng qua</CardContent></Card>
    </div>
  )
}