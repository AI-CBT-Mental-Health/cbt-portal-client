import {
  Activity,
  AlertTriangle,
  Calendar,
  ClipboardList,
  Eye,
  Heart,
  MessageCircle,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { severityLabel } from '@/core/format'
import { useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'

/** Thứ tự hiển thị phân bố mức độ — từ nặng xuống nhẹ để người giám sát nhìn đúng thứ tự ưu tiên. */
const SEVERITY_ORDER = ['severe', 'moderately-severe', 'moderate', 'mild', 'minimal']

/** Màu thanh phân bố: đậm dần theo mức độ. */
const SEVERITY_BAR = {
  severe: 'bg-red-600',
  'moderately-severe': 'bg-orange-500',
  moderate: 'bg-amber-500',
  mild: 'bg-yellow-400',
  minimal: 'bg-emerald-500',
}

const STATUS_LABEL = {
  scheduled: 'Đã lên lịch',
  in_progress: 'Đang diễn ra',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
  'no-show': 'Không đến',
}

/**
 * @file SupervisorDashboardPage — tổng quan toàn hệ thống + triage cảnh báo.
 *
 * Toàn bộ số liệu đến từ `GET /dashboard/supervisor` (`?from=&to=`): tổng bệnh
 * nhân/TVV, cảnh báo chờ xử lý, phiên theo trạng thái và phân bố mức độ.
 *
 * Trước đây 4 ô "8 TVV / 24 threads / 3 cảnh báo / 42% PHQ-9 cải thiện" và 3
 * thẻ hiệu quả TVV đều là số ghi cứng trong component — không ai đo được, và
 * "42% cải thiện" là con số điều trị bịa ra trên màn hình giám sát lâm sàng.
 */
export function SupervisorDashboardPage() {
  const { data, isLoading, isError } = useSupervisorDashboard()

  const totals = data?.totals || { clients: 0, counselors: 0 }
  const alerts = data?.alerts || { pending: 0, highSeverity: 0 }
  const sessions = data?.sessions || { inRange: 0, byStatus: {} }
  const severity = data?.clientSeverity || {}
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)

  const stats = [
    { label: 'Bệnh nhân', value: totals.clients, icon: Users, color: 'text-brand-600' },
    { label: 'Tham vấn viên', value: totals.counselors, icon: Eye, color: 'text-emerald-600' },
    { label: 'Cảnh báo chờ xử lý', value: alerts.pending, icon: AlertTriangle, color: 'text-red-600' },
    { label: 'Cảnh báo mức cao', value: alerts.highSeverity, icon: ShieldAlert, color: 'text-red-600' },
    { label: 'Phiên trong kỳ', value: sessions.inRange, icon: Calendar, color: 'text-brand-600' },
  ]

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-white/80">Giám sát</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Dashboard giám sát</h1>
            <p className="mt-1 text-white/90">
              Tổng quan hoạt động điều trị, phát hiện khủng hoảng sớm, hiệu quả trị liệu
            </p>
          </div>
        </div>
      </div>

      {isError && (
        <Card>
          <CardContent className="p-6">
            <p className="text-sm text-red-600">
              Không tải được dữ liệu giám sát. Kiểm tra kết nối rồi tải lại trang.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Stats grid */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    {isLoading ? (
                      <div className="h-9 w-12 animate-pulse rounded bg-brand-50" />
                    ) : (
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Phân bố mức độ trầm cảm */}
        <Card>
          <CardContent className="p-6">
            <SectionHeading eyebrow="Phân bố" title="Mức độ trầm cảm toàn hệ thống" icon={Heart} />
            {severityTotal === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có dữ liệu đánh giá.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {SEVERITY_ORDER.map((key) => {
                  const count = severity[key] ?? 0
                  const pct = severityTotal > 0 ? Math.round((count / severityTotal) * 100) : 0
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium">{severityLabel(key)}</span>
                        <span className="text-[var(--color-muted)]">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50">
                        <div
                          className={`h-full rounded-full ${SEVERITY_BAR[key]}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Trạng thái phiên trị liệu */}
        <Card>
          <CardContent className="p-6">
            <SectionHeading eyebrow="Vận hành" title="Trạng thái phiên trị liệu" icon={Activity} />
            {sessions.inRange === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có phiên nào.</p>
            ) : (
              <div className="mt-4 space-y-2">
                {Object.entries(sessions.byStatus).map(([status, count]) => (
                  <div
                    key={status}
                    className="flex items-center justify-between rounded-lg border border-[var(--color-border)] p-3"
                  >
                    <span className="text-sm font-medium">{STATUS_LABEL[status] ?? status}</span>
                    <Badge variant={status === 'completed' ? 'success' : status === 'cancelled' ? 'warning' : 'info'}>
                      {count}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-4 border-t pt-3 text-xs text-[var(--color-muted)]">
              {data?.counselorsNeedingSupervision ?? 0} tham vấn viên đang hoạt động dưới giám sát
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="grid gap-3 md:grid-cols-3">
        <Link to="/supervisor/threads" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <MessageCircle className="h-8 w-8 text-brand-600" />
              <div>
                <h3 className="font-bold">Threads realtime</h3>
                <p className="text-xs text-[var(--color-muted)]">Giám sát chat với crisis detection</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/supervisor/reports" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <ClipboardList className="h-8 w-8 text-emerald-600" />
              <div>
                <h3 className="font-bold">Reports lâm sàng</h3>
                <p className="text-xs text-[var(--color-muted)]">PHQ-9 trends, completion rates</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link to="/supervisor/reports" className="block">
          <Card interactive>
            <CardContent className="flex items-center gap-3 p-4">
              <Heart className="h-8 w-8 text-pink-600" />
              <div>
                <h3 className="font-bold">Clinical outcomes</h3>
                <p className="text-xs text-[var(--color-muted)]">Hiệu quả điều trị theo curriculum</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  )
}