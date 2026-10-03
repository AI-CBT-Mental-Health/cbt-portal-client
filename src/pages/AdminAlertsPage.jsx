import { AlertTriangle } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'

const ALERTS = [
  {
    id: 1,
    level: 'high',
    msg: 'Khách hàng c-1791060808895 triggered crisis keyword',
    ts: '2026-10-03 10:24',
  },
  {
    id: 2,
    level: 'medium',
    msg: 'Tham vấn viên chưa reply 24h cho 3 threads',
    ts: '2026-10-03 09:15',
  },
  {
    id: 3,
    level: 'low',
    msg: 'Backup database hoàn tất',
    ts: '2026-10-03 08:00',
  },
]

/**
 * @file AdminAlertsPage — system alerts với design soul.
 */
export function AdminAlertsPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Vận hành</h6>
        <h4>Cảnh báo <em>hệ thống</em></h4>
        <p>Theo dõi các sự kiện quan trọng từ hệ thống.</p>
      </div>

      <div className="cbt-stagger space-y-3">
        {ALERTS.map((a) => (
          <Card
            key={a.id}
            className="group overflow-hidden border-l-4 border-[var(--color-border)] hover:border-brand-300"
          >
            <CardContent className="flex items-center gap-4 p-4">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  a.level === 'high'
                    ? 'bg-red-100 text-red-700'
                    : a.level === 'medium'
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-sky-100 text-sky-700'
                }`}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{a.msg}</p>
                <div className="mt-1 text-xs text-[var(--color-muted)]">{a.ts}</div>
              </div>
              <Badge variant={a.level === 'high' ? 'high' : a.level === 'medium' ? 'medium' : 'info'}>
                {a.level}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
