import {
  CheckCircle2,
  Clock,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'

import {
  Badge,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'

const WEEKLY = [
  { day: 'T2', label: 'T2', value: 60 },
  { day: 'T3', label: 'T3', value: 80 },
  { day: 'T4', label: 'T4', value: 45 },
  { day: 'T5', label: 'T5', value: 70 },
  { day: 'T6', label: 'T6', value: 90 },
  { day: 'T7', label: 'T7', value: 55 },
  { day: 'CN', label: 'CN', value: 30 },
]

const KPIS = [
  { value: 32, caption: 'Tổng phiên', Icon: Users, severity: null },
  { value: 48, caption: 'Thời lượng TB', suffix: ' phút', Icon: Clock, severity: null },
  { value: 92, caption: 'Hoàn thành homework', suffix: '%', Icon: TrendingUp, severity: null },
  { value: 42, caption: 'PHQ-9 cải thiện TB', suffix: '%', Icon: TrendingDown, severity: null },
]

const PHQ9_DISTRIBUTION = [
  { label: 'None (0-4)', count: 8, percent: 18, color: 'bg-emerald-500' },
  { label: 'Mild (5-9)', count: 14, percent: 32, color: 'bg-lime-500' },
  { label: 'Moderate (10-14)', count: 12, percent: 27, color: 'bg-amber-500' },
  { label: 'Mod-Severe (15-19)', count: 7, percent: 16, color: 'bg-orange-500' },
  { label: 'Severe (20-27)', count: 3, percent: 7, color: 'bg-red-500' },
]

const CURRICULUM_OUTCOMES = [
  {
    id: 'curriculum-depression-001',
    name: 'Brief CBT — Trầm cảm',
    enrolled: 18,
    completed: 12,
    avgImprovement: 52,
  },
  {
    id: 'curriculum-anxiety-001',
    name: 'Brief CBT — Lo âu',
    enrolled: 14,
    completed: 9,
    avgImprovement: 47,
  },
  {
    id: 'curriculum-panic-ptsd-001',
    name: 'Brief CBT — Panic/PTSD',
    enrolled: 6,
    completed: 3,
    avgImprovement: 38,
  },
]

/**
 * @file SupervisorReportsPage — editorial redesign (Phase 5B).
 *
 * Thay đổi:
 *  - cbt-section-heading + DecorativeBlob → EditorialHero.
 *  - 4 ô cbt-stat-card + Counter → 4 EditorialStat.
 *  - 3 Card chart → 3 EditorialSection ruler-line.
 *  - Bar chart cột tailwind bg-eduwell → editorial bar trong row list.
 *  - Curriculum outcome border rounded-lg → EditorialRow divide-y.
 */
export function SupervisorReportsPage() {
  const max = Math.max(...WEEKLY.map((d) => d.value))
  const totalClients = PHQ9_DISTRIBUTION.reduce((s, d) => s + d.count, 0)

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      <EditorialHero
        eyebrow="Báo cáo"
        title="Hiệu suất"
        em="lâm sàng"
        description="Hiệu suất điều trị, PHQ-9 trends, outcomes theo curriculum."
      />

      {/* KPIs */}
      <EditorialSection eyebrow="Một." title="Chỉ số tổng quan" animationDelay={120}>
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

      {/* Sessions tuần */}
      <EditorialSection
        eyebrow="Hai."
        title="Sessions tuần 1 - 7/10/2026"
        meta={`Tổng: ${WEEKLY.reduce((s, d) => s + d.value, 0)} phiên`}
        animationDelay={220}
      >
        <EditorialRowList stagger={240} increment={50}>
          {WEEKLY.map((d) => {
            const pct = Math.round((d.value / max) * 100)
            return (
              <EditorialRow key={d.day}>
                <div className="flex items-center gap-4">
                  <span
                    className="w-12 shrink-0 text-[12px] uppercase tracking-[0.14em] text-slate-500"
                    style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                  >
                    {d.label}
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
        eyebrow="Ba."
        title={`PHQ-9 Distribution (${totalClients} KH)`}
        animationDelay={320}
      >
        <EditorialRowList stagger={340} increment={50}>
          {PHQ9_DISTRIBUTION.map((d) => (
            <EditorialRow key={d.label}>
              <div className="flex items-center gap-4">
                <span
                  className={`w-44 shrink-0 text-[12px] ${d.label.includes('Severe') || d.label.includes('Mod-Severe') ? 'font-bold text-slate-900' : 'text-slate-700'}`}
                >
                  {d.label}
                </span>
                <span
                  className="text-[20px] font-medium tabular-nums text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {d.count}
                  <span className="ml-2 text-sm text-slate-400">{d.percent}%</span>
                </span>
                <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${d.color}`}
                    style={{ width: `${d.percent * 2.5}%` }}
                  />
                </div>
              </div>
            </EditorialRow>
          ))}
        </EditorialRowList>
      </EditorialSection>

      {/* Curriculum outcomes */}
      <EditorialSection
        eyebrow="Bốn."
        title="Hiệu quả theo curriculum"
        animationDelay={420}
      >
        {CURRICULUM_OUTCOMES.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Chưa có curriculum nào được gán cho bệnh nhân."
          />
        ) : (
          <EditorialRowList stagger={440} increment={50}>
            {CURRICULUM_OUTCOMES.map((c) => {
              const completionPct = Math.round((c.completed / c.enrolled) * 100)
              return (
                <EditorialRow key={c.id}>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                      <div
                        className="flex-1 text-[15px] font-medium text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {c.name}
                      </div>
                      <Badge variant="info" className="text-[10px]">
                        {c.completed}/{c.enrolled} ({completionPct}%)
                      </Badge>
                    </div>
                    <div className="flex items-center gap-4 pl-7">
                      <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500">
                        PHQ-9 cải thiện
                      </span>
                      <span
                        className="text-[16px] font-medium tabular-nums text-emerald-700"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {c.avgImprovement}
                        <span className="ml-1 text-sm text-slate-400">%</span>
                      </span>
                      <div className="ml-auto h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${c.avgImprovement}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}