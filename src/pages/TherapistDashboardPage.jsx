import { AlertTriangle, Calendar, Clock, MessageCircle, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardContent, Counter, DecorativeBlob, SectionHeading } from '@/components/ui'
import { useTherapistDashboard } from '@/features/dashboard/data/useDashboard'
import { formatTime } from '@/features/schedule/domain/calendarUtils'
import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file TherapistDashboardPage — staff dashboard với 607 glass style.
 *
 * Số liệu từ `GET /dashboard/therapist`:
 *  - `counts.clients` / `counts.pendingAlerts` / `counts.upcomingSessions`
 *  - `clients[]` — chỉ gồm bệnh nhân được giao cho chính tham vấn viên này
 *    (BE lọc `assignedCounselorId = req.user.id`, không lộ chéo ca).
 *
 * Trước đây toàn bộ số và lịch ghi cứng trong component: mọi tham vấn viên thấy
 * đúng "12 khách / 8 phiên / 3 bài chờ chấm" và 4 buổi hẹn giả — số liệu vận
 * hành không đúng với ai, kể cả người đang nhìn.
 */
export function TherapistDashboardPage() {
  const user = getCurrentUser()
  const { data, isLoading, isError } = useTherapistDashboard()

  const counts = data?.counts || { clients: 0, pendingAlerts: 0, upcomingSessions: 0 }
  const upcoming = data?.upcomingSessions || []
  const clients = data?.clients || []
  const pendingAlerts = data?.pendingAlerts || []

  const stats = [
    { label: 'Khách hàng đang theo dõi', value: counts.clients, icon: Users, color: 'text-brand-600' },
    { label: 'Phiên sắp tới', value: counts.upcomingSessions, icon: Calendar, color: 'text-emerald-600' },
    { label: 'Cảnh báo chờ xử lý', value: counts.pendingAlerts, icon: MessageCircle, color: 'text-amber-600' },
  ]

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
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    {isLoading ? <div className="h-9 w-16 animate-pulse rounded bg-brand-50" /> : (
                      <Counter target={s.value} duration={1500} />
                    )}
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

      {isError && (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-red-600">
              Không tải được dữ liệu dashboard. Kiểm tra kết nối rồi tải lại trang.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">Buổi hẹn sắp tới</h2>
              <Link to="/therapist/schedule" className="text-sm font-semibold text-brand-600 hover:underline">
                Mở lịch
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="text-sm text-[var(--color-muted)]">
                Chưa có buổi hẹn nào. Tạo lịch ở trang Lịch.
              </p>
            ) : (
              <div className="space-y-2">
                {upcoming.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:border-brand-300 hover:shadow-sm"
                  >
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Clock className="h-3.5 w-3.5" />
                      <span className="text-xs font-bold">{formatTime(item.scheduledAt)}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="truncate font-semibold">
                        {item.clientName || item.title || 'Buổi hẹn'}
                      </div>
                      <div className="truncate text-xs text-[var(--color-muted)]">
                        {item.title
                          ? SESSION_TYPES.find((t) => t.value === item.type)?.label || item.type
                          : '—'}
                        {item.durationMin ? ` · ${item.durationMin} phút` : ''}
                      </div>
                    </div>
                    {item.status === 'completed' && (
                      <span className="cbt-badge cbt-badge-success">Hoàn thành</span>
                    )}
                    {item.status === 'cancelled' && (
                      <span className="cbt-badge cbt-badge-danger">Đã huỷ</span>
                    )}
                    {!['completed', 'cancelled'].includes(item.status) && (
                      <span className="cbt-badge cbt-badge-info">Sắp tới</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <SectionHeading
              eyebrow="Theo dõi"
              title="Cảnh báo cần xử lý"
              icon={AlertTriangle}
            />
            {pendingAlerts.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Không có cảnh báo nào.</p>
            ) : (
              <div className="mt-4 max-h-64 overflow-y-auto space-y-2 pr-1">
                {pendingAlerts.map((a) => (
                  <div key={a.id} className="rounded-lg border border-[var(--color-border)] p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{a.title || 'Cảnh báo'}</span>
                      <Badge variant={a.severity === 'high' ? 'destructive' : 'warning'}>
                        {a.severity}
                      </Badge>
                    </div>
                    {a.description && (
                      <p className="mt-1 text-xs text-[var(--color-muted)]">{a.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Danh sách bệnh nhân theo mức độ */}
      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold">Bệnh nhân theo mức độ</h2>
            <Link to="/therapist/clients" className="text-sm font-semibold text-brand-600 hover:underline">
              Xem tất cả
            </Link>
          </div>
          {clients.length === 0 ? (
            <p className="text-sm text-[var(--color-muted)]">Chưa có bệnh nhân nào được giao.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--color-border)] text-xs uppercase text-[var(--color-muted)]">
                  <tr>
                    <th className="py-2 pr-4">Mã ẩn danh</th>
                    <th className="py-2 pr-4">PHQ-9</th>
                    <th className="py-2 pr-4">Mức độ</th>
                    <th className="py-2 pr-4">Số buổi</th>
                    <th className="py-2">Buổi gần nhất</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((c) => (
                    <tr key={c.id} className="border-b border-[var(--color-border)] last:border-0">
                      <td className="py-2 pr-4 font-mono text-xs">{c.anonCode || c.id}</td>
                      <td className="py-2 pr-4 font-semibold">
                        {c.phq9Score != null ? `${c.phq9Score}/27` : '—'}
                      </td>
                      <td className="py-2 pr-4">
                        {c.severityLabel ? <Badge variant="info">{c.severityLabel}</Badge> : '—'}
                      </td>
                      <td className="py-2 pr-4">{c.totalSessions ?? 0}</td>
                      <td className="py-2 text-xs text-[var(--color-muted)]">
                        {c.lastSessionAt ? new Date(c.lastSessionAt).toLocaleDateString('vi-VN') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}