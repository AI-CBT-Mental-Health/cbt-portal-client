import { Heart, ShieldAlert, TrendingUp, Users } from 'lucide-react'

import {
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useAdminAnalytics } from '@/features/admin/data/useAdminAnalytics'
import { AnalyticsChart } from '@/features/admin/ui/AnalyticsChart'

export function AdminReportsPage() {
  const { data, isLoading, isError } = useAdminAnalytics()
  const growth = data?.growth6m ?? []
  const distribution = data?.severityDistribution ?? []
  const curricula = data?.curriculumCompletion ?? []
  const kpis = data?.kpis
  const highRisk = distribution.slice(3).reduce((sum, row) => sum + row.count, 0)
  const cards = [
    { caption: 'Tổng người dùng', value: kpis?.totalUsers, icon: Users },
    { caption: 'Tăng trưởng 6 tháng', value: kpis?.growthPct6m, suffix: '%', icon: TrendingUp },
    { caption: 'Cảnh báo khủng hoảng 30 ngày', value: kpis?.crisisAlerts30d, icon: ShieldAlert },
    { caption: 'Cải thiện mức độ TB', value: kpis?.improvementAvg, suffix: 'đ', icon: Heart },
  ]
  if (isError)
    return (
      <p role="alert" className="p-6">
        Không tải được báo cáo. Vui lòng tải lại trang.
      </p>
    )
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        title="Phân tích"
        em="lâm sàng"
        description="Tăng trưởng người dùng, phân bố mức độ và tỷ lệ hoàn thành chương trình điều trị."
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
          <EditorialSection
            title="Tăng trưởng người dùng 6 tháng"
            meta={`Tổng: ${growth.reduce((sum, row) => sum + row.value, 0)} lượt đăng ký`}
          >
            {growth.some((row) => row.value > 0) ? (
              <AnalyticsChart
                trend
                label="Người dùng đăng ký theo tháng"
                data={growth.map((row) => ({ name: row.month, value: row.value }))}
                series={[{ key: 'value', label: 'Người dùng mới', color: '#2563eb' }]}
              />
            ) : (
              <EditorialEmpty message="Chưa có lượt đăng ký trong 6 tháng gần nhất." />
            )}
          </EditorialSection>
          <div className="grid min-w-0 gap-8 lg:grid-cols-2">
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
              {highRisk > 0 && (
                <EditorialCallout
                  tone="rose"
                  label="Cần theo dõi"
                  message={`${highRisk} thân chủ ở mức vừa-nặng trở lên.`}
                />
              )}
            </EditorialSection>
            <EditorialSection title="Tỷ lệ hoàn thành chương trình điều trị">
              {curricula.length ? (
                <AnalyticsChart
                  percent
                  label="Tỷ lệ hoàn thành theo chương trình"
                  data={curricula.map((row) => ({ name: row.curriculumName, value: row.rate }))}
                  series={[{ key: 'value', label: 'Hoàn thành', color: '#059669' }]}
                />
              ) : (
                <EditorialEmpty message="Chưa có lượt đăng ký chương trình." />
              )}
              {curricula.some((row) => row.rate < 50) && (
                <EditorialCallout
                  tone="amber"
                  label="Cần xem lại"
                  message="Một số chương trình có tỷ lệ hoàn thành dưới 50%."
                />
              )}
            </EditorialSection>
          </div>
        </>
      )}
    </div>
  )
}
