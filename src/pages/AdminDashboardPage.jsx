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
 * `GET /dashboard/cohorts` (phân bố mức độ + thống kê quiz).
 *
 * Thay đổi:
 *  - Hero `bg-eduwell` → EditorialHero serif 44px + em.
 *  - 4 ô `cbt-stat-card` + Counter → 4 EditorialStat grid 4-up.
 *  - 2 Card "Phân bố" / "Thống kê quiz" → 2 EditorialSection ruler-line.
 *  - Quiz stats: tách thành EditorialRow trong EditorialRowList.
 *  - Bỏ Progress component riêng → editorial bar.
 */
export function AdminDashboardPage() {
  const { data: overview, isLoading: loadingOverview } = useSupervisorDashboard()
  const { data: cohorts, isLoading: loadingCohorts } = useCohortStats()

  const totals = overview?.totals || { clients: 0, counselors: 0 }
  const alerts = overview?.alerts || { pending: 0, highSeverity: 0 }
  const severity = cohorts?.clientSeverity || {}
  const quiz = cohorts?.quiz || { total: 0, completed: 0, inProgress: 0, averageScore: 0 }
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)
  const completionPct = quiz.total > 0 ? Math.round((quiz.completed / quiz.total) * 100) : 0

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
    <div className="mx-auto max-w-4xl space-y-12">
      {/* Hero */}
      <EditorialHero
        eyebrow="Một."
        title="Tổng quan"
        em="vận hành"
        description="Quy mô người dùng, phân bố mức độ trầm cảm và thống kê đào tạo trên toàn hệ thống MIND."
      />

      {/* Stats — 4 EditorialStat */}
      <EditorialSection
        eyebrow="Hai."
        title="Số liệu nền tảng"
        animationDelay={120}
      >
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.Icon
            return (
              <div key={s.caption} className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={loadingOverview ? null : s.value}
                    caption={s.caption}
                    severity={s.severity}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Phân bố mức độ */}
      <EditorialSection
        eyebrow="Ba."
        title="Mức độ trầm cảm"
        meta={`${severityTotal} lượt đánh giá`}
        animationDelay={220}
      >
        {loadingCohorts || severityTotal === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có dữ liệu đánh giá."
          />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách mức độ trầm cảm">
            {SEVERITY_ORDER.map((key) => {
              const count = severity[key] ?? 0
              const pct = Math.round((count / severityTotal) * 100)
              return (
                <EditorialRow key={key}>
                  <div className="flex items-center gap-4">
                    <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                      {severityLabel(key)}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {count}
                      <span className="ml-2 text-sm text-slate-400">{pct}%</span>
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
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

      {/* Thống kê quiz */}
      <EditorialSection
        eyebrow="Bốn."
        title="Đào tạo & quiz"
        animationDelay={320}
      >
        {loadingCohorts ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy số liệu quiz." />
        ) : quiz.total === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Chưa có bài quiz nào được giao."
          />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Danh sách đào tạo & quiz">
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                  Tổng giao
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {quiz.total}
                </span>
                <span className="text-[12px] text-slate-400">bài</span>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                  Đang làm
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {quiz.inProgress}
                </span>
                <span className="text-[12px] text-slate-400">bài</span>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                  Hoàn thành
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {quiz.completed}
                  <span className="ml-2 text-sm text-slate-400">/ {quiz.total} ({completionPct}%)</span>
                </span>
                <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-4">
                <span className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                  Điểm TB
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-brand-700"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {quiz.averageScore}
                  <span className="ml-1 text-sm text-slate-400">%</span>
                </span>
                <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-brand-600"
                    style={{ width: `${quiz.averageScore}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
            <EditorialRow>
              <div className="flex items-center gap-2 text-[12px] text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                Điểm được tính trên {quiz.total - quiz.inProgress} bài đã nộp
              </div>
            </EditorialRow>
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}