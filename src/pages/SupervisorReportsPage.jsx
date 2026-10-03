import { BarChart3, Clock, TrendingUp, Users } from 'lucide-react'

import { Card, CardContent, Counter, DecorativeBlob, SectionHeading } from '@/components/ui'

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
  { label: 'Tỷ lệ hoàn thành', value: 92, suffix: '%', icon: TrendingUp, color: 'text-amber-600' },
]

/**
 * @file SupervisorReportsPage — báo cáo với design soul.
 */
export function SupervisorReportsPage() {
  const max = Math.max(...WEEKLY.map((d) => d.value))
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Báo cáo</h6>
        <h4>Báo cáo <em>giám sát</em></h4>
        <p>Hiệu suất hoạt động trị liệu trong tuần.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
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

      <Card>
        <CardContent className="p-6">
          <div className="mb-6 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold">Báo cáo tuần 1 - 7/10/2026</h2>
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
    </div>
  )
}
