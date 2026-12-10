import { Clock, TrendingDown, TrendingUp, Users } from 'lucide-react'

import { EditorialEmpty, EditorialHero, EditorialSection, EditorialStat } from '@/components/ui'
import { useSupervisorAnalytics } from '@/features/admin/data/useSupervisorAnalytics'
import { AnalyticsChart } from '@/features/admin/ui/AnalyticsChart'

const DAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function SupervisorReportsPage() {
  const { data, isLoading, isError } = useSupervisorAnalytics()
  const kpis = data?.kpis
  const weekly = DAYS.map((day) => ({
    name: day,
    value: data?.weeklySessions?.find((row) => row.day === day)?.value ?? 0,
  }))
  const distribution = data?.severityDistribution ?? []
  const curricula = data?.curriculumCompletion ?? []
  const cards = [
    {
      caption: 'Cải thiện mức độ TB',
      value: kpis?.improvementPct,
      suffix: '%',
      icon: TrendingDown,
    },
    { caption: 'Tổng phiên', value: kpis?.totalSessions30d, icon: Users },
    { caption: 'Thời lượng TB', value: kpis?.avgSessionDurationMin, suffix: ' phút', icon: Clock },
    {
      caption: 'Hoàn thành bài tập',
      value: kpis?.homeworkCompletionPct,
      suffix: '%',
      icon: TrendingUp,
    },
  ]
  if (isError)
    return (
      <p role="alert" className="p-6">
        Không tải được báo cáo giám sát. Vui lòng tải lại trang.
      </p>
    )
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        eyebrow="Báo cáo"
        title="Hiệu suất"
        em="lâm sàng"
        description="Hoạt động điều trị trong tuần, phân bố mức độ và hiệu quả từng chương trình."
      />
      <section aria-label="Chỉ số tổng quan" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <EditorialStat
            key={card.caption}
            {...card}
            value={isLoading ? null : (card.value ?? 0)}
          />
        ))}
      </section>
      {isLoading ? (
        <p role="status">Đang tải báo cáo…</p>
      ) : (
        <>
          <div className="grid min-w-0 gap-8 lg:grid-cols-2">
            <EditorialSection
              title="Phiên trong tuần"
              meta={`Tổng: ${weekly.reduce((sum, row) => sum + row.value, 0)} phiên`}
            >
              {weekly.some((row) => row.value > 0) ? (
                <AnalyticsChart
                  label="Số phiên theo ngày trong tuần"
                  data={weekly}
                  series={[{ key: 'value', label: 'Phiên điều trị', color: '#2563eb' }]}
                />
              ) : (
                <EditorialEmpty message="Chưa có phiên trong tuần này." />
              )}
            </EditorialSection>
            <EditorialSection title="Phân bố mức độ">
              {distribution.some((row) => row.count > 0) ? (
                <AnalyticsChart
                  severity
                  label="Số thân chủ theo mức độ"
                  data={distribution.map((row) => ({ name: row.bucket, value: row.count }))}
                  series={[{ key: 'value', label: 'Thân chủ', color: '#059669' }]}
                />
              ) : (
                <EditorialEmpty message="Chưa có dữ liệu mức độ." />
              )}
            </EditorialSection>
          </div>
          <EditorialSection title="Hiệu quả theo chương trình điều trị">
            {curricula.length ? (
              <AnalyticsChart
                percent
                label="So sánh tỷ lệ hoàn thành và cải thiện mức độ"
                data={curricula.map((row) => ({
                  name: row.curriculumName,
                  completion:
                    row.enrolled > 0 ? Math.round((row.completed / row.enrolled) * 100) : 0,
                  improvement: row.avgImprovement ?? 0,
                }))}
                series={[
                  { key: 'completion', label: 'Hoàn thành', color: '#2563eb' },
                  { key: 'improvement', label: 'Cải thiện mức độ', color: '#059669' },
                ]}
              />
            ) : (
              <EditorialEmpty message="Chưa có chương trình điều trị được gán." />
            )}
          </EditorialSection>
        </>
      )}
    </div>
  )
}
