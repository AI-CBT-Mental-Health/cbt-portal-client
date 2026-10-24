import {
  Heart,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react'

import {
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useAdminAnalytics } from '@/features/admin/data/useAdminAnalytics'

/** Màu sắt theo band PHQ-9 — editorial restraint, tone-on-tone nhạt dần. */
const PHQ9_BUCKET_COLORS = [
  'bg-emerald-500',
  'bg-lime-500',
  'bg-amber-500',
  'bg-orange-500',
  'bg-red-500',
]

/**
 * @file AdminReportsPage — editorial redesign (Phase 5B).
 *
 * Phase 5B: thay mock `GROWTH/KPIS/PHQ9_DISTRIBUTION/CURRICULUM_COMPLETION`
 * bằng dữ liệu thật từ `GET /api/v1/admin/reports/analytics` qua hook
 * `useAdminAnalytics()`.
 *
 * Design editorial giữ nguyên 100%:
 *  - EditorialHero serif 44px
 *  - 4 EditorialStat grid 4-up
 *  - EditorialSection ruler-line
 *  - EditorialCallout tone="rose" cho high-risk PHQ-9
 *  - EditorialCallout tone="amber" cho curriculum < 50%
 *
 * Empty case: từng section render `<EditorialEmpty>` khi thiếu data — DB
 * đang rỗng (0 PHQ-9, 0 enrollment) thì hầu hết sẽ hiển thị empty state.
 *
 * Thay đổi:
 *  - DecorativeBlob + cbt-section-heading → EditorialHero serif 44px.
 *  - 4 ô cbt-stat-card + Counter → 4 EditorialStat.
 *  - 3 Card chart → 3 EditorialSection ruler-line.
 *  - Bar chart (cột tailwind bg-eduwell) → editorial bar trong row list.
 *  - PHQ-9 callout box đỏ → EditorialCallout tone="rose".
 */
export function AdminReportsPage() {
  const { data, isLoading } = useAdminAnalytics()

  // Tránh crash khi `data` chưa sẵn — mọi truy cập sau đều dùng default an toàn.
  const kpis = data?.kpis
  const growth6m = data?.growth6m ?? []
  const phq9Distribution = data?.phq9Distribution ?? []
  const curriculumCompletion = data?.curriculumCompletion ?? []

  /** Mod-severe + severe — tính tổng 2 bucket cuối cho callout high-risk. */
  const highRisk =
    (phq9Distribution[3]?.count ?? 0) + (phq9Distribution[4]?.count ?? 0)

  const totalPhq9 = phq9Distribution.reduce((sum, b) => sum + b.count, 0)
  const totalGrowth = growth6m.reduce((sum, g) => sum + g.value, 0)

  /** Avg completion rate, làm tròn; null nếu không có curriculum nào. */
  const avgRate =
    curriculumCompletion.length > 0
      ? Math.round(
          curriculumCompletion.reduce((sum, c) => sum + c.rate, 0) /
            curriculumCompletion.length,
        )
      : null

  /** Growth 6 tháng có data không — kiểm tra bất kỳ value > 0. */
  const hasGrowth = growth6m.some((g) => g.value > 0)
  const growthMax = Math.max(1, ...growth6m.map((g) => g.value))

  /** Có curriculum nào dưới ngưỡng 50% thì show callout "Cần review". */
  const hasCurriculumBelow50 = curriculumCompletion.some((c) => c.rate < 50)

  // KPI display — map icon + caption, value = 0 khi data rỗng (KHÔNG dùng mock).
  const kpiCards = [
    {
      value: kpis?.totalUsers ?? 0,
      caption: 'Tổng users',
      Icon: Users,
      severity: null,
    },
    {
      value: kpis?.growthPct6m ?? 0,
      caption: 'Tăng trưởng 6 tháng',
      suffix: '%',
      Icon: TrendingUp,
      severity: null,
    },
    {
      value: kpis?.crisisAlerts30d ?? 0,
      caption: 'Crisis alerts 30 ngày',
      Icon: ShieldAlert,
      severity: 'severe',
    },
    {
      value: kpis?.phq9ImprovementAvg ?? 0,
      caption: 'PHQ-9 cải thiện TB',
      suffix: 'đ',
      Icon: Heart,
      severity: null,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <EditorialHero
        eyebrow="Một."
        title="Phân tích"
        em="lâm sàng"
        description="Tăng trưởng người dùng, phân bố PHQ-9, completion rate theo chương trình giảng dạy và chỉ số khủng hoảng."
      />

      {/* KPIs */}
      <EditorialSection
        eyebrow="Hai."
        title="Chỉ số tổng quan"
        animationDelay={120}
      >
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {kpiCards.map((k) => {
            const Icon = k.Icon
            return (
              <div key={k.caption} className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={isLoading ? null : k.value}
                    caption={k.caption}
                    suffix={k.suffix}
                    severity={k.severity}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Tăng trưởng 6 tháng */}
      <EditorialSection
        eyebrow="Ba."
        title="Tăng trưởng người dùng 6 tháng"
        meta={`Tổng: ${totalGrowth} lượt`}
        animationDelay={220}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy dữ liệu tăng trưởng." />
        ) : !hasGrowth ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có lượt đăng ký nào trong 6 tháng gần nhất."
          />
        ) : (
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách tăng trưởng người dùng 6 tháng">
            {growth6m.map((d) => {
              const pct = Math.round((d.value / growthMax) * 100)
              return (
                <EditorialRow key={d.month}>
                  <div className="flex items-center gap-4">
                    <span
                      className="w-16 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500"
                      style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                    >
                      {d.month}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {d.value}
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600"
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

      {/* PHQ-9 distribution */}
      <EditorialSection
        eyebrow="Bốn."
        title="Phân bố PHQ-9"
        meta={totalPhq9 > 0 ? `n=${totalPhq9}` : undefined}
        animationDelay={320}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy phân bố PHQ-9." />
        ) : totalPhq9 === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có dữ liệu PHQ-9."
          />
        ) : (
          <>
            <EditorialRowList stagger={340} increment={50} scroll="Danh sách phân bố phq-9">
              {phq9Distribution.map((b, idx) => (
                <EditorialRow key={b.bucket}>
                  <div className="flex items-center gap-4">
                    <span className="w-44 shrink-0 text-[12px] font-medium text-slate-700">
                      {b.bucket}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {b.count}
                      <span className="ml-2 text-sm text-slate-400">{b.percent}%</span>
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${PHQ9_BUCKET_COLORS[idx] ?? 'bg-slate-400'}`}
                        style={{ width: `${b.percent * 2.5}%` }}
                      />
                    </div>
                  </div>
                </EditorialRow>
              ))}
            </EditorialRowList>
            {highRisk > 0 && (
              <div className="mt-8">
                <EditorialCallout
                  tone="rose"
                  label="Cảnh báo hệ thống"
                  message={`${highRisk} client có PHQ-9 ≥ 15 — cần hard-block ngay khi vào intake.`}
                />
              </div>
            )}
          </>
        )}
      </EditorialSection>

      {/* Curriculum Completion */}
      <EditorialSection
        eyebrow="Năm."
        title="Tỷ lệ hoàn thành chương trình giảng dạy"
        meta={avgRate != null ? `Trung bình: ${avgRate}%` : undefined}
        animationDelay={420}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy tỷ lệ hoàn thành." />
        ) : curriculumCompletion.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có lượt đăng ký nào trong hệ thống."
          />
        ) : (
          <>
            <EditorialRowList stagger={440} increment={50} scroll="Danh sách tỷ lệ hoàn thành chương trình giảng dạy">
              {curriculumCompletion.map((c) => (
                <EditorialRow key={c.curriculumId}>
                  <div className="flex items-center gap-4">
                    <span className="w-44 shrink-0 text-[13px] font-medium text-slate-700">
                      {c.curriculumName}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {c.completed}
                      <span className="ml-2 text-sm text-slate-400">
                        / {c.enrolled} ({c.rate}%)
                      </span>
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-600"
                        style={{ width: `${c.rate}%` }}
                      />
                    </div>
                  </div>
                </EditorialRow>
              ))}
            </EditorialRowList>
            {hasCurriculumBelow50 && (
              <div className="mt-8">
                <EditorialCallout
                  tone="amber"
                  label="Cần xem lại"
                  message="Một số chương trình giảng dạy có tỷ lệ hoàn thành dưới 50% — cần xem lại giáo trình và khối lượng bài tập."
                />
              </div>
            )}
          </>
        )}
      </EditorialSection>
    </div>
  )
}
