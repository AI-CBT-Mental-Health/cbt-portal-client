import {
  Activity,
  BarChart3,
  Heart,
  ShieldAlert,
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
  SectionHeading,
} from '@/components/ui'

const GROWTH = [
  { month: 'T5', value: 40 },
  { month: 'T6', value: 65 },
  { month: 'T7', value: 55 },
  { month: 'T8', value: 80 },
  { month: 'T9', value: 95 },
  { month: 'T10', value: 100 },
]

const KPIS = [
  { label: 'Tổng users', value: 1240, icon: Users, color: 'text-brand-600' },
  { label: 'Tăng trưởng 6 tháng', value: 150, suffix: '%', icon: TrendingUp, color: 'text-emerald-600' },
  { label: 'Crisis alerts (30 ngày)', value: 28, icon: ShieldAlert, color: 'text-red-600' },
  { label: 'Avg PHQ-9 cải thiện', value: 6.2, suffix: 'đ', icon: Heart, color: 'text-pink-600' },
]

const PHQ9_DISTRIBUTION = [
  { bucket: '0–4 (minimal)', count: 320, percent: 32, color: 'bg-emerald-500' },
  { bucket: '5–9 (mild)', count: 280, percent: 28, color: 'bg-lime-500' },
  { bucket: '10–14 (moderate)', count: 240, percent: 24, color: 'bg-amber-500' },
  { bucket: '15–19 (mod-severe)', count: 120, percent: 12, color: 'bg-orange-500' },
  { bucket: '20–27 (severe)', count: 40, percent: 4, color: 'bg-red-500' },
]

const CURRICULUM_COMPLETION = [
  { name: 'Depression 8-session', enrolled: 340, completed: 180, rate: 53 },
  { name: 'Anxiety 8-session', enrolled: 290, completed: 165, rate: 57 },
  { name: 'Panic/PTSD 8-session', enrolled: 145, completed: 62, rate: 43 },
]

/**
 * @file AdminReportsPage — clinical system reports.
 */
export function AdminReportsPage() {
  const max = Math.max(...GROWTH.map((d) => d.value))
  return (
    <div className="space-y-6">
      <DecorativeBlob className="bg-brand-200/20" />
      <div className="cbt-section-heading" data-divider="true">
        <h6>Phân tích</h6>
        <h4>Báo cáo <em>lâm sàng</em></h4>
        <p>Tăng trưởng, PHQ-9 distribution, curriculum completion và crisis metrics.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {KPIS.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{k.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={k.value} duration={2000} suffix={k.suffix || ''} />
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

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardContent className="p-6">
            <div className="mb-6 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold">Tăng trưởng người dùng 6 tháng</h2>
            </div>
            <div className="grid grid-cols-6 items-end gap-3" style={{ height: '200px' }}>
              {GROWTH.map((d) => (
                <div key={d.month} className="flex h-full flex-col items-center justify-end">
                  <div className="mb-1 text-xs font-bold text-brand-600">{d.value}</div>
                  <div
                    className="w-full rounded-t-lg bg-eduwell shadow-glow-brand transition-all duration-500 hover:opacity-80"
                    style={{ height: `${(d.value / max) * 100}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-6 gap-3 text-center text-xs font-semibold text-[var(--color-muted)]">
              {GROWTH.map((d) => (
                <div key={d.month}>{d.month}</div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold">PHQ-9 Distribution</h2>
              <Badge variant="info">n=1000</Badge>
            </div>
            <div className="space-y-3">
              {PHQ9_DISTRIBUTION.map((b) => (
                <div key={b.bucket}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-semibold">{b.bucket}</span>
                    <span className="font-bold">
                      {b.count} ({b.percent}%)
                    </span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-[var(--color-border)]">
                    <div
                      className={`h-full ${b.color} transition-all duration-1000`}
                      style={{ width: `${b.percent * 2.5}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              <ShieldAlert className="h-4 w-4" />
              <span>
                <strong>{PHQ9_DISTRIBUTION[3].count + PHQ9_DISTRIBUTION[4].count} clients (16%)</strong>{' '}
                có PHQ-9 ≥ 15 — cần hard-block ngay khi vào intake.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold">Curriculum Completion Rate</h2>
            <Badge variant="info">Avg: 51%</Badge>
          </div>
          <div className="space-y-3">
            {CURRICULUM_COMPLETION.map((c) => (
              <div key={c.name}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold">{c.name}</span>
                  <span>
                    <strong>{c.completed}</strong>/{c.enrolled} ({c.rate}%)
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-[var(--color-border)]">
                  <div
                    className="h-full bg-eduwell shadow-glow-brand transition-all duration-1000"
                    style={{ width: `${c.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-700">
            <TrendingDown className="h-4 w-4" />
            Panic/PTSD có completion rate thấp nhất — cần review giáo trình và homework load.
          </div>
        </CardContent>
      </Card>
    </div>
  )
}