import { AlertTriangle, CheckCircle2, FileQuestion, GraduationCap, Users } from 'lucide-react'

import {
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  Progress,
  SectionHeading,
} from '@/components/ui'
import { severityLabel } from '@/core/format'
import { useCohortStats, useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'

const SEVERITY_ORDER = ['severe', 'moderately-severe', 'moderate', 'mild', 'minimal']
const SEVERITY_BAR = {
  severe: 'bg-red-600',
  'moderately-severe': 'bg-orange-500',
  moderate: 'bg-amber-500',
  mild: 'bg-yellow-400',
  minimal: 'bg-emerald-500',
}

/**
 * @file AdminDashboardPage — tổng quan vận hành: quy mô, phân bố mức độ, quiz.
 *
 * Nguồn: `GET /dashboard/supervisor` (quy mô người dùng + cảnh báo) và
 * `GET /dashboard/cohorts` (phân bố mức độ + thống kê quiz).
 *
 * Trước đây là 4 số ghi cứng (1240 người / 86 TVV / 2580 phiên / 5 cảnh báo) kèm
 * nhãn "+12% tháng này" không có nguồn — trên màn hình quản trị mà không đo được
 * thì con số nào cũng là bịa.
 */
export function AdminDashboardPage() {
  const { data: overview, isLoading: loadingOverview } = useSupervisorDashboard()
  const { data: cohorts, isLoading: loadingCohorts } = useCohortStats()

  const totals = overview?.totals || { clients: 0, counselors: 0 }
  const alerts = overview?.alerts || { pending: 0, highSeverity: 0 }
  const severity = cohorts?.clientSeverity || {}
  const quiz = cohorts?.quiz || { total: 0, completed: 0, inProgress: 0, averageScore: 0 }
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)

  const stats = [
    { label: 'Bệnh nhân', value: totals.clients, icon: Users, color: 'text-brand-600' },
    { label: 'Tham vấn viên', value: totals.counselors, icon: GraduationCap, color: 'text-emerald-600' },
    {
      label: 'Cảnh báo chờ',
      value: alerts.pending,
      icon: AlertTriangle,
      color: 'text-red-600',
    },
    { label: 'Cảnh báo mức cao', value: alerts.highSeverity, icon: AlertTriangle, color: 'text-red-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative">
          <p className="text-sm uppercase tracking-wide text-white/80">Quản trị</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-white/90">Tổng quan vận hành hệ thống CBT Portal</p>
        </div>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    {loadingOverview ? (
                      <div className="h-9 w-12 animate-pulse rounded bg-brand-50" />
                    ) : (
                      <Counter target={s.value} duration={1800} />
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
        <Card>
          <CardContent className="p-6">
            <SectionHeading eyebrow="Phân bố" title="Mức độ trầm cảm" icon={Users} />
            {loadingCohorts || severityTotal === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có dữ liệu đánh giá.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {SEVERITY_ORDER.map((key) => {
                  const count = severity[key] ?? 0
                  const pct = Math.round((count / severityTotal) * 100)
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

        <Card>
          <CardContent className="p-6">
            <SectionHeading eyebrow="Đào tạo" title="Thống kê quiz" icon={FileQuestion} />
            {loadingCohorts ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Đang tải...</p>
            ) : quiz.total === 0 ? (
              <p className="mt-4 text-sm text-[var(--color-muted)]">Chưa có bài quiz nào được giao.</p>
            ) : (
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-[var(--color-border)] p-3">
                    <div className="text-xs text-[var(--color-muted)]">Tổng bài giao</div>
                    <div className="cbt-stat-card-value text-xl">{quiz.total}</div>
                  </div>
                  <div className="rounded-lg border border-[var(--color-border)] p-3">
                    <div className="text-xs text-[var(--color-muted)]">Đang làm</div>
                    <div className="cbt-stat-card-value text-xl">{quiz.inProgress}</div>
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Đã hoàn thành</span>
                    <span className="text-[var(--color-muted)]">
                      {quiz.completed}/{quiz.total}
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-brand-50">
                    <div
                      className="h-full rounded-full bg-emerald-500"
                      style={{
                        width: `${quiz.total > 0 ? Math.round((quiz.completed / quiz.total) * 100) : 0}%`,
                      }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">Điểm trung bình</span>
                    <span className="font-bold text-brand-700">{quiz.averageScore}%</span>
                  </div>
                  <Progress
                    value={quiz.averageScore}
                    className="mt-1 h-1"
                    aria-label="Điểm trung bình quiz"
                  />
                </div>
                <div className="flex items-center gap-1 text-xs text-emerald-600">
                  <CheckCircle2 className="h-3 w-3" />
                  Điểm được tính trên {quiz.total - quiz.inProgress} bài đã nộp
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}