import { AlertTriangle, MessageSquare, TrendingUp, Users } from 'lucide-react'

import { Card, CardContent, Counter, DecorativeBlob, SectionHeading } from '@/components/ui'

const STATS = [
  { label: 'Người dùng', value: 1240, icon: Users, color: 'text-brand-600' },
  { label: 'Tham vấn viên', value: 86, icon: Users, color: 'text-emerald-600' },
  { label: 'Phiên/tháng', value: 2580, icon: MessageSquare, color: 'text-amber-600' },
  { label: 'Cảnh báo', value: 5, icon: AlertTriangle, color: 'text-red-600' },
]

/**
 * @file AdminDashboardPage — admin dense style với 4 stats.
 */
export function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative">
          <p className="text-sm uppercase tracking-wide text-white/80">Quản trị</p>
          <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Admin Dashboard</h1>
          <p className="mt-1 text-white/90">Tổng quan vận hành hệ thống CBT Portal</p>
        </div>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {STATS.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={s.value} duration={1800} />
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs text-emerald-600">
                <TrendingUp className="h-3 w-3" /> +12% tháng này
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
