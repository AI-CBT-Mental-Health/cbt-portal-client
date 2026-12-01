import { AlertTriangle, GraduationCap, Users } from 'lucide-react'

import { EditorialEmpty, EditorialHero, EditorialSection, EditorialStat } from '@/components/ui'
import { severityLabel } from '@/core/format'
import { AnalyticsChart } from '@/features/admin/ui/AnalyticsChart'
import { useCohortStats, useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'

const SEVERITIES = [
  ['severe', '#dc2626'],
  ['moderately-severe', '#ea580c'],
  ['moderate', '#d97706'],
  ['mild', '#eab308'],
  ['minimal', '#059669'],
]

export function AdminDashboardPage() {
  const {
    data: overview,
    isLoading: loadingOverview,
    isError: overviewError,
  } = useSupervisorDashboard()
  const { data: cohorts, isLoading: loadingCohorts, isError: cohortError } = useCohortStats()
  const totals = overview?.totals ?? {}
  const alerts = overview?.alerts ?? {}
  const assignments = cohorts?.assignments ?? {}
  const severity = SEVERITIES.map(([key, fill]) => ({
    name: severityLabel(key),
    value: cohorts?.clientSeverity?.[key] ?? 0,
    fill,
  }))
  const stats = [
    { caption: 'Bệnh nhân', value: totals.clients ?? 0, icon: Users },
    { caption: 'Tham vấn viên', value: totals.counselors ?? 0, icon: GraduationCap },
    {
      caption: 'Cảnh báo chờ',
      value: alerts.pending ?? 0,
      icon: AlertTriangle,
      severity: alerts.pending > 0 ? 'moderate' : null,
    },
    {
      caption: 'Mức cao',
      value: alerts.highSeverity ?? 0,
      icon: AlertTriangle,
      severity: alerts.highSeverity > 0 ? 'severe' : null,
    },
  ]
  const completionPct =
    assignments.total > 0 ? Math.round((assignments.completed / assignments.total) * 100) : 0
  return (
    <div className="staff-overview mx-auto w-full space-y-8 py-6 sm:py-8">
      <EditorialHero
        eyebrow="Quản trị nền tảng"
        className="staff-page-header"
        title="Tổng quan"
        em="vận hành"
        description="Quy mô người dùng, phân bố mức độ trầm cảm và thống kê đào tạo trên toàn hệ thống MIND."
      />
      {(overviewError || cohortError) && (
        <p role="alert">Không tải được một phần dữ liệu tổng quan. Vui lòng tải lại trang.</p>
      )}
      <EditorialSection title="Số liệu nền tảng">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <EditorialStat
              key={stat.caption}
              {...stat}
              value={loadingOverview ? null : stat.value}
            />
          ))}
        </div>
      </EditorialSection>
      <div className="grid min-w-0 gap-8 lg:grid-cols-2">
        <EditorialSection
          title="Mức độ trầm cảm"
          meta={`${severity.reduce((sum, row) => sum + row.value, 0)} lượt đánh giá`}
        >
          {loadingCohorts ? (
            <p role="status">Đang tải đánh giá…</p>
          ) : severity.some((row) => row.value > 0) ? (
            <AnalyticsChart
              label="Phân bố mức độ trầm cảm"
              data={severity}
              series={[{ key: 'value', label: 'Lượt đánh giá', color: '#059669' }]}
            />
          ) : (
            <EditorialEmpty message="Chưa có dữ liệu đánh giá." />
          )}
        </EditorialSection>
        <EditorialSection
          title="Bài tập trị liệu"
          meta={`Tổng giao: ${assignments.total ?? 0} bài`}
        >
          {loadingCohorts ? (
            <p role="status">Đang tải số liệu bài tập…</p>
          ) : assignments.total > 0 ? (
            <>
              <AnalyticsChart
                label="Trạng thái bài tập trị liệu"
                data={[
                  { name: 'Đang làm', value: assignments.inProgress ?? 0, fill: '#2563eb' },
                  { name: 'Hoàn thành', value: assignments.completed ?? 0, fill: '#059669' },
                ]}
                series={[{ key: 'value', label: 'Bài tập', color: '#2563eb' }]}
              />
              <div className="mt-4 grid grid-cols-2 gap-4">
                <EditorialStat caption="Tỷ lệ hoàn thành" value={completionPct} suffix="%" />
                <EditorialStat caption="Điểm TB" value={assignments.averageScore ?? 0} suffix="%" />
              </div>
            </>
          ) : (
            <EditorialEmpty message="Chưa có bài tập nào được giao." />
          )}
        </EditorialSection>
      </div>
    </div>
  )
}
