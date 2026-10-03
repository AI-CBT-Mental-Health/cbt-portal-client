import { BarChart3, TrendingUp, Users } from 'lucide-react'

import { Card, CardContent, Counter, DecorativeBlob, SectionHeading } from '@/components/ui'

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
]

/**
 * @file AdminReportsPage — reports với design soul.
 */
export function AdminReportsPage() {
  const max = Math.max(...GROWTH.map((d) => d.value))
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Phân tích</h6>
        <h4>Báo cáo <em>hệ thống</em></h4>
        <p>Tăng trưởng, retention và engagement của người dùng.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2">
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
    </div>
  )
}
