import {
  BarChart3,
  CheckCircle2,
  Clock,
  Heart,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  Counter,
  DecorativeBlob,
  Progress,
  SectionHeading,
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
  { label: 'Tổng phiên', value: 32, icon: Users, color: 'text-brand-600' },
  { label: 'Thời lượng TB (phút)', value: 48, icon: Clock, color: 'text-emerald-600' },
  { label: 'Tỷ lệ hoàn thành homework', value: 92, suffix: '%', icon: TrendingUp, color: 'text-amber-600' },
  { label: 'PHQ-9 cải thiện TB', value: 42, suffix: '%', icon: TrendingDown, color: 'text-emerald-600' },
]

const PHQ9_DISTRIBUTION = [
  { label: 'None (0-4)', count: 8, percent: 18 },
  { label: 'Mild (5-9)', count: 14, percent: 32 },
  { label: 'Moderate (10-14)', count: 12, percent: 27 },
  { label: 'Mod-Severe (15-19)', count: 7, percent: 16 },
  { label: 'Severe (20-27)', count: 3, percent: 7 },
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
 * @file SupervisorReportsPage — clinical reports với PHQ-9 distribution, curriculum outcomes.
 */
export function SupervisorReportsPage() {
  const max = Math.max(...WEEKLY.map((d) => d.value))
  const totalClients = PHQ9_DISTRIBUTION.reduce((s, d) => s + d.count, 0)

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Báo cáo</h6>
        <h4>Báo cáo <em>lâm sàng</em></h4>
        <p>Hiệu suất điều trị, PHQ-9 trends, outcomes theo curriculum.</p>
      </div>

      {/* KPIs */}
      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{k.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={k.value} duration={1800} suffix={k.suffix || ''} />
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${k.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Weekly sessions */}
        <Card>
          <CardContent className="p-6">
            <div className="mb-6 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold">Sessions tuần 1 - 7/10/2026</h2>
            </div>
            <div className="grid grid-cols-7 items-end gap-2 sm:gap-3" style={{ height: '200px' }}>
              {WEEKLY.map((d) => (
                <div key={d.day} className="flex h-full flex-col items-center justify-end">
                  <div className="mb-1 text-xs font-bold text-brand-600">{d.value}</div>
                  <div
                    className="w-full rounded-t-lg bg-eduwell shadow-glow-brand transition-all duration-500 hover:opacity-80"
                    style={{ height: `${(d.value / max) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-[var(--color-muted)] sm:gap-3">
              {WEEKLY.map((d) => (
                <div key={d.day}>{d.label}</div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* PHQ-9 distribution */}
        <Card>
          <CardContent className="p-6">
            <SectionHeading
              eyebrow="Lâm sàng"
              title={`PHQ-9 Distribution (${totalClients} KH)`}
              icon={Heart}
            />
            <div className="mt-4 space-y-3">
              {PHQ9_DISTRIBUTION.map((d, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between text-sm">
                    <span className={d.label.includes('Severe') || d.label.includes('Mod-Severe') ? 'font-bold' : ''}>
                      {d.label}
                    </span>
                    <span className="font-bold">
                      {d.count} ({d.percent}%)
                    </span>
                  </div>
                  <Progress
                    value={d.percent}
                    className={`mt-1 h-2 ${
                      d.label.includes('Severe') || d.label.includes('Mod-Severe')
                        ? '[&>div]:bg-red-500'
                        : d.label.includes('Moderate')
                          ? '[&>div]:bg-amber-500'
                          : '[&>div]:bg-emerald-500'
                    }`}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Curriculum outcomes */}
      <Card>
        <CardContent className="p-6">
          <SectionHeading
            eyebrow="Outcomes"
            title="Hiệu quả theo curriculum"
            icon={CheckCircle2}
          />
          <div className="mt-4 space-y-3">
            {CURRICULUM_OUTCOMES.map((c) => (
              <div key={c.id} className="rounded-lg border p-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold">{c.name}</h3>
                  <Badge variant="info">
                    {c.completed}/{c.enrolled} hoàn thành (
                    {Math.round((c.completed / c.enrolled) * 100)}%)
                  </Badge>
                </div>
                <div className="mt-2 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--color-muted)]">PHQ-9 cải thiện trung bình</span>
                    <span className="font-bold text-emerald-600">
                      <TrendingDown className="inline h-3 w-3" /> {c.avgImprovement}%
                    </span>
                  </div>
                  <Progress value={c.avgImprovement} className="h-1" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}