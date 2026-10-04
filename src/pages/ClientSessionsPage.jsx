import { Link } from 'react-router-dom'
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Sparkles,
  Video,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatDateTime } from '@/core/format'

/**
 * @file ClientSessionsPage — client xem sessions sắp tới + lịch sử + homework.
 */
const UPCOMING = [
  {
    id: 1,
    time: '2026-10-08T15:00:00',
    counselor: 'TS. Trần Thanh Hà',
    type: 'video',
    sessionNumber: 4,
    sessionTitle: 'Thought Record 7-cột & Challenging',
  },
]

const HISTORY = [
  { id: 1, time: '2026-10-01T15:00:00', counselor: 'TS. Trần Thanh Hà', sessionNumber: 3, status: 'completed' },
  { id: 2, time: '2026-09-24T15:00:00', counselor: 'TS. Trần Thanh Hà', sessionNumber: 2, status: 'completed' },
  { id: 3, time: '2026-09-17T15:00:00', counselor: 'TS. Trần Thanh Hà', sessionNumber: 1, status: 'completed' },
]

const HOMEWORK = [
  { id: 1, title: 'Thought Record 7-cột', dueDate: '2026-10-14', status: 'in_progress' },
  { id: 2, title: 'Mood Monitoring Chart', dueDate: '2026-10-14', status: 'in_progress' },
]

export function ClientSessionsPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Sessions</h6>
        <h4>Buổi trị liệu <em>của tôi</em></h4>
        <p>Quản lý lịch buổi hẹn, xem lịch sử và hoàn thành bài tập.</p>
      </div>

      {/* Upcoming */}
      <Card variant="gradient-border">
        <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
        <CardContent className="p-6">
          <SectionHeading eyebrow="Sắp tới" title="Buổi tiếp theo" icon={Calendar} />
          {UPCOMING.map((s) => (
            <div key={s.id} className="mt-3 flex flex-wrap items-center gap-4 rounded-lg bg-brand-50 p-4">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                <Calendar className="h-4 w-4" />
                <span className="text-xs font-bold">
                  {new Date(s.time).toLocaleDateString('vi-VN', { day: '2-digit' })}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="truncate font-bold">Buổi {s.sessionNumber}: {s.sessionTitle}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(s.time)}
                  </span>
                  <span>với {s.counselor}</span>
                </div>
              </div>
              <Button variant="brand" size="lg">
                <Video className="h-4 w-4" /> Tham gia
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Homework */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Bài tập" title="Homework cần hoàn thành" icon={Sparkles} />
          <div className="mt-3 space-y-2">
            {HOMEWORK.map((hw) => (
              <Link
                key={hw.id}
                to="/client/exercises"
                className="flex items-center gap-3 rounded-lg border p-3 transition hover:border-brand-300 hover:bg-brand-50"
              >
                <FileText className="h-5 w-5 text-brand-600" />
                <div className="flex-1">
                  <div className="font-medium">{hw.title}</div>
                  <div className="text-xs text-[var(--color-muted)]">Hạn: {hw.dueDate}</div>
                </div>
                <Badge variant="info">Đang làm</Badge>
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* History */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Lịch sử" title="Các buổi đã hoàn thành" />
          <div className="mt-3 space-y-2">
            {HISTORY.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-lg border p-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                <div className="flex-1">
                  <div className="font-medium">Buổi {s.sessionNumber}</div>
                  <div className="text-xs text-[var(--color-muted)]">
                    {formatDateTime(s.time)} • với {s.counselor}
                  </div>
                </div>
                <Link to="/client/exercises">
                  <Button variant="outline" size="sm">
                    Xem lại
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}