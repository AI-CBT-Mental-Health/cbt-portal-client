import { Badge, Card, CardContent } from '@/components/ui'

/**
 * @file AdminAlertsPage.
 */
export function AdminAlertsPage() {
  const alerts = [
    { id: 1, level: 'high', msg: 'Khách hàng c-1791060808895 triggered crisis keyword', ts: '2026-10-03 10:24' },
    { id: 2, level: 'medium', msg: 'Tham vấn viên chưa reply 24h cho 3 threads', ts: '2026-10-03 09:15' },
  ]
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Cảnh báo hệ thống</h1>
      <div className="space-y-2">
        {alerts.map((a) => (
          <Card key={a.id}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <Badge variant={a.level === 'high' ? 'danger' : 'warning'}>{a.level}</Badge>
                <p className="mt-2 text-sm">{a.msg}</p>
              </div>
              <span className="text-xs text-[var(--color-muted)]">{a.ts}</span>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}