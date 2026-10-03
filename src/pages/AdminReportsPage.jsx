import { Card, CardContent } from '@/components/ui'

/**
 * @file AdminReportsPage.
 */
export function AdminReportsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Báo cáo hệ thống</h1>
      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold">Tăng trưởng người dùng 6 tháng</h3>
          <div className="mt-4 flex items-end gap-1 h-32">
            {[40, 65, 55, 80, 95, 100].map((v, i) => (
              <div key={i} className="flex-1 rounded-t bg-[var(--gradient-eduwell)]" style={{ height: `${v}%` }} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}