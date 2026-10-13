import {
  Heart,
  ShieldAlert,
  TrendingUp,
  Users,
} from 'lucide-react'

import {
  EditorialCallout,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'

/** Mock growth data — trong phase sau sẽ được feed từ BE analytics endpoint. */
const GROWTH = [
  { month: 'T5', value: 40 },
  { month: 'T6', value: 65 },
  { month: 'T7', value: 55 },
  { month: 'T8', value: 80 },
  { month: 'T9', value: 95 },
  { month: 'T10', value: 100 },
]

/** Mock KPIs — BE analytics endpoint sẽ thay thế các số này bằng dữ liệu thật. */
const KPIS = [
  { value: 1240, caption: 'Tổng users', Icon: Users, severity: null },
  { value: 150, caption: 'Tăng trưởng 6 tháng', suffix: '%', Icon: TrendingUp, severity: null },
  { value: 28, caption: 'Crisis alerts 30 ngày', Icon: ShieldAlert, severity: 'severe' },
  { value: 6.2, caption: 'PHQ-9 cải thiện TB', suffix: 'đ', Icon: Heart, severity: null },
]

/** Phân bố PHQ-9 — nguồn: BE cohort stats. */
const PHQ9_DISTRIBUTION = [
  { bucket: '0–4 (minimal)', count: 320, percent: 32, color: 'bg-emerald-500' },
  { bucket: '5–9 (mild)', count: 280, percent: 28, color: 'bg-lime-500' },
  { bucket: '10–14 (moderate)', count: 240, percent: 24, color: 'bg-amber-500' },
  { bucket: '15–19 (mod-severe)', count: 120, percent: 12, color: 'bg-orange-500' },
  { bucket: '20–27 (severe)', count: 40, percent: 4, color: 'bg-red-500' },
]

/** Completion rate per curriculum — sẽ được tính từ enrollment data. */
const CURRICULUM_COMPLETION = [
  { name: 'Depression 8-session', enrolled: 340, completed: 180, rate: 53 },
  { name: 'Anxiety 8-session', enrolled: 290, completed: 165, rate: 57 },
  { name: 'Panic/PTSD 8-session', enrolled: 145, completed: 62, rate: 43 },
]

/**
 * @file AdminReportsPage — editorial redesign (Phase 5B).
 *
 * Thay đổi:
 *  - DecorativeBlob + cbt-section-heading → EditorialHero serif 44px.
 *  - 4 ô cbt-stat-card + Counter → 4 EditorialStat.
 *  - 3 Card chart → 3 EditorialSection ruler-line.
 *  - Bar chart (cột tailwind bg-eduwell) → editorial bar trong row list.
 *  - PHQ-9 callout box đỏ → EditorialCallout tone="rose".
 */
export function AdminReportsPage() {
  const max = Math.max(...GROWTH.map((d) => d.value))
  const highRisk = PHQ9_DISTRIBUTION[3].count + PHQ9_DISTRIBUTION[4].count
  const avgRate = Math.round(
    CURRICULUM_COMPLETION.reduce((s, c) => s + c.rate, 0) / CURRICULUM_COMPLETION.length,
  )

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <EditorialHero
        eyebrow="Một."
        title="Phân tích"
        em="lâm sàng"
        description="Tăng trưởng người dùng, phân bố PHQ-9, completion rate theo curriculum và crisis metrics."
      />

      {/* KPIs */}
      <EditorialSection
        eyebrow="Hai."
        title="Chỉ số tổng quan"
        animationDelay={120}
      >
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {KPIS.map((k) => {
            const Icon = k.Icon
            return (
              <div key={k.caption} className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={k.value}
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

      {/* Tăng trưởng */}
      <EditorialSection
        eyebrow="Ba."
        title="Tăng trưởng người dùng 6 tháng"
        meta={`Tổng: ${GROWTH.reduce((s, g) => s + g.value, 0)} lượt`}
        animationDelay={220}
      >
        <EditorialRowList stagger={240} increment={50}>
          {GROWTH.map((d) => {
            const pct = Math.round((d.value / max) * 100)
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
      </EditorialSection>

      {/* PHQ-9 distribution */}
      <EditorialSection
        eyebrow="Bốn."
        title="PHQ-9 Distribution"
        meta="n=1000"
        animationDelay={320}
      >
        <EditorialRowList stagger={340} increment={50}>
          {PHQ9_DISTRIBUTION.map((b) => (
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
                    className={`h-full rounded-full ${b.color}`}
                    style={{ width: `${b.percent * 2.5}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
          ))}
        </EditorialRowList>
        <div className="mt-8">
          <EditorialCallout
            tone="rose"
            label="Cảnh báo hệ thống"
            message={`${highRisk} clients (16%) có PHQ-9 ≥ 15 — cần hard-block ngay khi vào intake.`}
          />
        </div>
      </EditorialSection>

      {/* Curriculum Completion */}
      <EditorialSection
        eyebrow="Năm."
        title="Curriculum Completion Rate"
        meta={`Avg: ${avgRate}%`}
        animationDelay={420}
      >
        <EditorialRowList stagger={440} increment={50}>
          {CURRICULUM_COMPLETION.map((c) => (
            <EditorialRow key={c.name}>
              <div className="flex items-center gap-4">
                <span className="w-44 shrink-0 text-[13px] font-medium text-slate-700">
                  {c.name}
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {c.completed}
                  <span className="ml-2 text-sm text-slate-400">/ {c.enrolled} ({c.rate}%)</span>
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
        {CURRICULUM_COMPLETION.some((c) => c.rate < 50) && (
          <div className="mt-8">
            <EditorialCallout
              tone="amber"
              label="Cần review"
              message="Panic/PTSD có completion rate thấp nhất — cần review giáo trình và homework load."
            />
          </div>
        )}
      </EditorialSection>
    </div>
  )
}