import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  List,
  MapPin,
  Video,
  User as UserIcon,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatDateTime } from '@/core/format'

const SESSIONS = [
  { id: 1, time: '2026-10-06T09:00', client: 'Nguyễn Văn A', type: 'video', sessionNumber: 3, curriculum: 'CBT Trầm cảm' },
  { id: 2, time: '2026-10-06T14:00', client: 'Trần Thị B', type: 'in_person', sessionNumber: 5, curriculum: 'CBT Lo âu' },
  { id: 3, time: '2026-10-07T10:30', client: 'Lê Văn C', type: 'video', sessionNumber: 2, curriculum: 'CBT Trầm cảm' },
  { id: 4, time: '2026-10-08T15:00', client: 'Phạm K.D', type: 'video', sessionNumber: 7, curriculum: 'CBT Panic/PTSD' },
  { id: 5, time: '2026-10-09T09:00', client: 'Hoàng Thị E', type: 'in_person', sessionNumber: 4, curriculum: 'CBT Lo âu' },
  { id: 6, time: '2026-10-10T11:00', client: 'Võ Văn F', type: 'video', sessionNumber: 1, curriculum: 'CBT Trầm cảm' },
]

const typeMeta = {
  video: { label: 'Video', icon: Video, variant: 'brand' },
  in_person: { label: 'Trực tiếp', icon: MapPin, variant: 'info' },
}

/**
 * @file TherapistSchedulePage — week calendar + list view, agenda cập nhật.
 */
export function TherapistSchedulePage() {
  const [view, setView] = useState('week') // 'week' | 'list'
  const [weekStart, setWeekStart] = useState(new Date('2026-10-05'))

  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(weekStart)
    d.setDate(d.getDate() + i)
    return d
  })

  const sessionsByDay = weekDays.map((day) => ({
    day,
    sessions: SESSIONS.filter((s) => new Date(s.time).toDateString() === day.toDateString()),
  }))

  const totalThisWeek = SESSIONS.filter((s) => {
    const d = new Date(s.time)
    return d >= weekStart && d < new Date(weekStart.getTime() + 7 * 86400000)
  })

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Lịch trình</h6>
        <h4>Lịch <em>của tôi</em></h4>
        <p>Tất cả buổi trị liệu sắp tới trong tuần này và tuần sau.</p>
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setWeekStart(new Date(weekStart.getTime() - 7 * 86400000))}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-sm font-semibold">
              Tuần {weekStart.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })} -{' '}
              {new Date(weekStart.getTime() + 6 * 86400000).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' })}
            </div>
            <Button variant="outline" size="icon" onClick={() => setWeekStart(new Date(weekStart.getTime() + 7 * 86400000))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="info">{totalThisWeek.length} buổi tuần này</Badge>
            <div className="flex rounded-lg border border-[var(--color-border)] p-1">
              <button
                onClick={() => setView('week')}
                className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${view === 'week' ? 'bg-brand-100 text-brand-700' : ''}`}
              >
                <Calendar className="h-3 w-3" /> Tuần
              </button>
              <button
                onClick={() => setView('list')}
                className={`flex items-center gap-1 rounded px-2 py-1 text-xs ${view === 'list' ? 'bg-brand-100 text-brand-700' : ''}`}
              >
                <List className="h-3 w-3" /> Danh sách
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {view === 'week' ? (
        <WeekView sessionsByDay={sessionsByDay} />
      ) : (
        <ListView sessions={SESSIONS} />
      )}
    </div>
  )
}

function WeekView({ sessionsByDay }) {
  return (
    <div className="grid gap-3 md:grid-cols-7">
      {sessionsByDay.map(({ day, sessions }, idx) => (
        <Card key={idx} className="min-h-[200px]">
          <CardContent className="p-3">
            <div className="text-center">
              <div className="text-xs text-[var(--color-muted)]">
                {day.toLocaleDateString('vi-VN', { weekday: 'short' })}
              </div>
              <div className="text-lg font-bold text-brand-700">
                {day.getDate()}
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {sessions.length === 0 ? (
                <p className="text-center text-xs text-[var(--color-muted)]">—</p>
              ) : (
                sessions.map((s) => {
                  const meta = typeMeta[s.type]
                  return (
                    <Link
                      key={s.id}
                      to={`/therapist/sessions/${s.id}`}
                      className="block rounded-lg border border-brand-200 bg-brand-50 p-2 text-xs transition hover:border-brand-400 hover:shadow-sm"
                    >
                      <div className="font-bold text-brand-700">
                        {new Date(s.time).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                      <div className="truncate font-semibold">{s.client}</div>
                      <div className="mt-1 flex items-center gap-1 text-[10px] text-[var(--color-muted)]">
                        <meta.icon className="h-3 w-3" />
                        Buổi {s.sessionNumber}
                      </div>
                    </Link>
                  )
                })
              )}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function ListView({ sessions }) {
  return (
    <div className="cbt-stagger space-y-3">
      {sessions.map((s) => {
        const meta = typeMeta[s.type]
        const Icon = meta.icon
        return (
          <Card key={s.id} interactive>
            <CardContent className="flex flex-wrap items-center gap-4 p-4">
              <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-eduwell text-white shadow-glow-brand">
                <Calendar className="h-4 w-4" />
                <span className="text-xs font-bold">
                  {new Date(s.time).toLocaleDateString('vi-VN', { day: '2-digit' })}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{s.client}</div>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(s.time)}
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="h-3 w-3" />
                    Buổi {s.sessionNumber} • {s.curriculum}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={meta.variant}>
                  <Icon className="h-3 w-3" /> {meta.label}
                </Badge>
                <Link to={`/therapist/sessions/${s.id}`}>
                  <Button variant="brand" size="sm">
                    Vào buổi
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}