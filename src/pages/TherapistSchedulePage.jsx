import { Calendar, Clock, Video, User as UserIcon } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatDateTime } from '@/core/format'

const SESSIONS = [
  { id: 1, time: '2026-10-06T09:00', client: 'Nguyễn Văn A', type: 'video' },
  { id: 2, time: '2026-10-06T14:00', client: 'Trần Thị B', type: 'in_person' },
  { id: 3, time: '2026-10-07T10:30', client: 'Lê Văn C', type: 'video' },
  { id: 4, time: '2026-10-08T15:00', client: 'Phạm K.D', type: 'video' },
]

const typeMeta = {
  video: { label: 'Video call', icon: Video, variant: 'brand' },
  in_person: { label: 'Trực tiếp', icon: UserIcon, variant: 'info' },
}

/**
 * @file TherapistSchedulePage — schedule grid với design soul.
 */
export function TherapistSchedulePage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Lịch trình</h6>
        <h4>Lịch <em>của tôi</em></h4>
        <p>Tất cả buổi trị liệu sắp tới trong tuần này và tuần sau.</p>
      </div>

      <div className="cbt-stagger space-y-3">
        {SESSIONS.map((s) => {
          const meta = typeMeta[s.type]
          const Icon = meta.icon
          return (
            <Card key={s.id} interactive>
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                  <Calendar className="h-4 w-4" />
                  <span className="text-xs font-bold">
                    {new Date(s.time).toLocaleDateString('vi-VN', { day: '2-digit' })}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate font-bold">{s.client}</div>
                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-muted)]">
                    <Clock className="h-3 w-3" />
                    <span>{formatDateTime(s.time)}</span>
                  </div>
                </div>
                <Badge variant={meta.variant}>
                  <Icon className="h-3 w-3" /> {meta.label}
                </Badge>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
