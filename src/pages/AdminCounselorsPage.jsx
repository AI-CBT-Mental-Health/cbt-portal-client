import { Check, X } from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'

const PENDING = [
  { id: 1, name: 'Nguyễn Mới Tốt Nghiệp', specialty: 'CBT, Trầm cảm', applied: '2026-10-01' },
  { id: 2, name: 'Trần Thanh Hà', specialty: 'Lo âu, Stress', applied: '2026-09-28' },
  { id: 3, name: 'Lê Minh Khoa', specialty: 'CBT, Mindfulness', applied: '2026-09-25' },
]

/**
 * @file AdminCounselorsPage — approval queue với design soul.
 */
export function AdminCounselorsPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Duyệt</h6>
        <h4>Duyệt tham vấn <em>viên</em></h4>
        <p>Danh sách TVV đang chờ phê duyệt hồ sơ chuyên môn.</p>
      </div>

      <div className="cbt-stagger space-y-3">
        {PENDING.map((p) => (
          <Card key={p.id} className="group border-[var(--color-border)]">
            <CardContent className="flex items-center gap-4 p-4">
              <div className="cbt-avatar-ring h-12 w-12 shrink-0">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
                  {p.name.charAt(0)}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="truncate font-bold">{p.name}</h3>
                <p className="mt-1 truncate text-sm text-[var(--color-muted)]">
                  {p.specialty}
                </p>
                <div className="mt-1 text-xs text-[var(--color-muted)]">
                  Ứng tuyển: {p.applied}
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="brand" size="sm">
                  <Check className="h-4 w-4" /> Duyệt
                </Button>
                <Button variant="outline" size="sm">
                  <X className="h-4 w-4" /> Từ chối
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
