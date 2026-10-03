import { Briefcase, Calendar, Clock, MessageCircle, TrendingUp, Users } from 'lucide-react'

import { Card, CardContent, Counter, DecorativeBlob } from '@/components/ui'
import { getCurrentUser } from '@/data/mockAuth'

const STATS = [
  { label: 'Khách hàng đang theo dõi', value: 12, icon: Users, color: 'text-brand-600' },
  { label: 'Phiên tuần này', value: 8, icon: Calendar, color: 'text-emerald-600' },
  { label: 'Bài tập chờ chấm', value: 3, icon: MessageCircle, color: 'text-amber-600' },
]

const TODAY_SCHEDULE = [
  { id: 1, time: '09:00', client: 'Nguyễn V.A.', type: 'Video call', status: 'upcoming' },
  { id: 2, time: '11:00', client: 'Trần T.B.', type: 'Trị liệu cá nhân', status: 'upcoming' },
  { id: 3, time: '14:30', client: 'Lê M.C.', type: 'Đánh giá PHQ-9', status: 'pending' },
  { id: 4, time: '16:00', client: 'Phạm K.D.', type: 'Video call', status: 'completed' },
]

/**
 * @file TherapistDashboardPage — staff dashboard với 607 glass style.
 */
export function TherapistDashboardPage() {
  const user = getCurrentUser()

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative">
          <p className="text-sm uppercase tracking-wide text-white/80">Dashboard</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Chào {user?.fullName ?? 'bạn'}</h1>
          <p className="mt-1 text-white/90">Tổng quan hoạt động trị liệu của bạn hôm nay</p>
        </div>
      </div>

      {/* Stats grid */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
        {STATS.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={s.value} duration={1500} />
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Today's schedule + activity */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Lịch hôm nay</h2>
              <span className="text-xs text-[var(--color-muted)]">4 buổi</span>
            </div>
            <div className="space-y-2">
              {TODAY_SCHEDULE.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:border-brand-300 hover:shadow-sm"
                >
                  <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Clock className="h-3.5 w-3.5" />
                    <span className="text-xs font-bold">{item.time}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="truncate font-semibold">{item.client}</div>
                    <div className="truncate text-xs text-[var(--color-muted)]">{item.type}</div>
                  </div>
                  {item.status === 'completed' && <span className="cbt-badge cbt-badge-success">Hoàn thành</span>}
                  {item.status === 'upcoming' && <span className="cbt-badge cbt-badge-info">Sắp tới</span>}
                  {item.status === 'pending' && <span className="cbt-badge cbt-badge-warning">Chờ</span>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <h2 className="mb-4 text-lg font-bold">Hiệu suất tháng</h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-muted)]">Tỷ lệ hoàn thành</span>
                  <span className="font-bold text-emerald-600">94%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-emerald-50">
                  <div className="h-full w-[94%] rounded-full bg-emerald-500" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-muted)]">Đánh giá trung bình</span>
                  <span className="font-bold text-brand-600">4.8/5</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50">
                  <div className="h-full w-[96%] rounded-full bg-eduwell" />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--color-muted)]">Tham gia khóa học</span>
                  <span className="font-bold text-amber-600">7/10</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-amber-50">
                  <div className="h-full w-[70%] rounded-full bg-amber-500" />
                </div>
              </div>
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-lg bg-brand-50 p-3 text-sm">
              <TrendingUp className="h-4 w-4 text-brand-600" />
              <span className="text-[var(--color-text)]">+12% so với tháng trước</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
