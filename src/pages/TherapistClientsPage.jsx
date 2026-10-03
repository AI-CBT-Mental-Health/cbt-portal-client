import { Award, Briefcase, TrendingUp } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'

const CLIENTS = [
  { id: 1, name: 'Nguyễn Văn A', phq9: 14, severity: 'moderately_severe', lastSession: '2026-10-02' },
  { id: 2, name: 'Trần Thị B', phq9: 8, severity: 'mild', lastSession: '2026-10-01' },
  { id: 3, name: 'Lê Văn C', phq9: 18, severity: 'moderately_severe', lastSession: '2026-09-30' },
  { id: 4, name: 'Phạm K.D', phq9: 5, severity: 'minimal', lastSession: '2026-09-28' },
]

const severityVariant = (sev) => {
  if (sev === 'minimal' || sev === 'mild') return 'success'
  if (sev === 'moderate') return 'warning'
  return 'high'
}

/**
 * @file TherapistClientsPage — list of clients với design soul.
 */
export function TherapistClientsPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Theo dõi</h6>
        <h4>Khách hàng <em>của tôi</em></h4>
        <p>Danh sách khách hàng đang trong liệu trình CBT, cập nhật theo thời gian thực.</p>
      </div>

      <div className="cbt-stagger space-y-3">
        {CLIENTS.map((c) => (
          <Card key={c.id} interactive className="group">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="cbt-avatar-ring h-12 w-12 shrink-0">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
                  {c.name.charAt(0)}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="truncate font-bold">{c.name}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3 w-3" /> Phiên cuối: {c.lastSession}
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3 w-3" /> PHQ-9:{' '}
                    <span className="font-bold" style={{ color: severityColor(c.severity) }}>
                      {c.phq9}/27
                    </span>
                  </span>
                </div>
              </div>
              <div className="text-right">
                <Badge variant={severityVariant(c.severity)}>{severityLabel(c.severity)}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
