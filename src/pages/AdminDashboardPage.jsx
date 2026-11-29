import { AlertTriangle, CheckCircle2, GraduationCap, Users } from 'lucide-react'

import {
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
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
 * @file AdminDashboardPage — editorial redesign (Phase 5B).
 *
 * Nguồn: `GET /dashboard/supervisor` (quy mô người dùng + cảnh báo) và
 * `GET /dashboard/cohorts` (phân bố mức độ + thống kê assignments).
 *
 * Thay đổi:
 *  - Hero `bg-eduwell` → EditorialHero serif 44px + em.
 *  - 4 ô `cbt-stat-card` + Counter → 4 EditorialStat grid 4-up.
 *  - 2 Card "Phân bố" / "Thống kê assignments" → 2 EditorialSection ruler-line.
 *  - Quiz stats: tách thành EditorialRow trong EditorialRowList.
 *  - Bỏ Progress component riêng → editorial bar.
 */
export function AdminDashboardPage() {
  const { data: overview, isLoading: loadingOverview } = useSupervisorDashboard()
  const { data: cohorts, isLoading: loadingCohorts } = useCohortStats()

  const totals = overview?.totals || { clients: 0, counselors: 0 }
  const alerts = overview?.alerts || { pending: 0, highSeverity: 0 }
  const severity = cohorts?.clientSeverity || {}
  const assignments = cohorts?.assignments || {
    total: 0,
    completed: 0,
    inProgress: 0,
    averageScore: 0,
  }
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)
  const completionPct =
    assignments.total > 0 ? Math.round((assignments.completed / assignments.total) * 100) : 0

  const stats = [
    {
      value: totals.clients,
      caption: 'Bệnh nhân',
      Icon: Users,
      severity: null,
    },
    {
      value: totals.counselors,
      caption: 'Tham vấn viên',
      Icon: GraduationCap,
      severity: null,
    },
    {
      value: alerts.pending,
      caption: 'Cảnh báo chờ',
      Icon: AlertTriangle,
      severity: alerts.pending > 3 ? 'severe' : alerts.pending > 0 ? 'moderate' : null,
    },
    {
      value: alerts.highSeverity,
      caption: 'Mức cao',
      Icon: AlertTriangle,
      severity: alerts.highSeverity > 0 ? 'severe' : null,
    },
  ]

  return (
    <div className="staff-overview mx-auto w-full space-y-8 py-6 sm:py-8">
      {/* Hero */}
      <EditorialHero
        eyebrow="Quản trị nền tảng"
        className="staff-page-header"
        title="Tổng quan"
        em="vận hành"
        description="Quy mô người dùng, phân bố mức độ trầm cảm và thống kê đào tạo trên toàn hệ thống MIND."
      />

      {/* Stats — 4 EditorialStat */}
      <EditorialSection title="Số liệu nền tảng" animationDelay={120}>
        <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.Icon
            return (
              <EditorialStat
                key={s.caption}
                icon={Icon}
                value={loadingOverview ? null : s.value}
                caption={s.caption}
                severity={s.severity}
              />
            )
          })}
        </div>
      </EditorialSection>

      {/* Phân bố mức độ */}
      <EditorialSection
        title="Mức độ trầm cảm"
        meta={`${severityTotal} lượt đánh giá`}
        animationDelay={220}
      >
        {loadingCohorts || severityTotal === 0 ? (
          <EditorialEmpty eyebrow="Mới." message="Chưa có dữ liệu đánh giá." />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách mức độ trầm cảm">
            {SEVERITY_ORDER.map((key) => {
              const count = severity[key] ?? 0
              const pct = Math.round((count / severityTotal) * 100)
              return (
                <EditorialRow key={key}>
                  <div className="flex items-center gap-4">
                    <span className="w-32 shrink-0 text-[11px] text-slate-500">
                      {severityLabel(key)}
                    </span>
                    <span className="text-[20px] font-medium tabular-nums text-slate-900">
                      {count}
                      <span className="ml-2 text-sm text-slate-400">{pct}%</span>
                    </span>
                    <div className="ml-auto h-2 w-40 min-w-0 shrink overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${SEVERITY_BAR[key]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Thống kê assignments */}
      <EditorialSection title="Bài tập trị liệu" animationDelay={320}>
        {loadingCohorts ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy số liệu bài tập." />
        ) : assignments.total === 0 ? (
          <EditorialEmpty eyebrow="Trống." message="Chưa có bài tập nào được giao." />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Danh sách đào tạo & assignments">
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] text-slate-500">Tổng giao</span>
                <span className="text-[20px] font-medium tabular-nums text-slate-900">
                  {assignments.total}
                </span>
                <span className="text-[12px] text-slate-400">bài</span>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] text-slate-500">Đang làm</span>
                <span className="text-[20px] font-medium tabular-nums text-slate-900">
                  {assignments.inProgress}
                </span>
                <span className="text-[12px] text-slate-400">bài</span>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] text-slate-500">Hoàn thành</span>
                <span className="text-[20px] font-medium tabular-nums text-slate-900">
                  {assignments.completed}
                  <span className="ml-2 text-sm text-slate-400">
                    / {assignments.total} ({completionPct}%)
                  </span>
                </span>
                <div className="ml-auto h-2 w-40 min-w-0 shrink overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] text-slate-500">Điểm TB</span>
                <span className="text-[20px] font-medium tabular-nums text-brand-700">
                  {assignments.averageScore}
                  <span className="ml-1 text-sm text-slate-400">%</span>
                </span>
                <div className="ml-auto h-2 w-40 min-w-0 shrink overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${assignments.averageScore}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-2 text-[12px] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                Điểm được tính trên {assignments.total - assignments.inProgress} bài đã nộp
              </div>
            </EditorialRow>
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}
