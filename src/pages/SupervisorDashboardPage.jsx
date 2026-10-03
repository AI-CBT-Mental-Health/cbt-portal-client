import { AlertTriangle, Eye, MessageCircle, Users } from 'lucide-react'

import { Card, CardContent, Counter, DecorativeBlob, SectionHeading } from '@/components/ui'

const STATS = [
  { label: 'TVV đang hoạt động', value: 8, icon: Users, color: 'text-brand-600' },
  { label: 'Threads theo dõi', value: 24, icon: MessageCircle, color: 'text-emerald-600' },
  { label: 'Cảnh báo', value: 3, icon: AlertTriangle, color: 'text-red-600' },
]

const RECENT_ALERTS = [
  { id: 1, level: 'high', text: 'TVV #5 chưa review note 3 ngày', when: '2h trước' },
  { id: 2, level: 'medium', text: 'PHQ-9 KH #12 tăng từ 8 → 14', when: '5h trước' },
  { id: 3, level: 'low', text: 'Tỷ lệ hoàn thành tuần giảm 5%', when: '1 ngày' },
]

/**
 * @file SupervisorDashboardPage — staff glass style.
 */
export function SupervisorDashboardPage() {
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-eduwell p-6 text-white shadow-glow-brand sm:p-8">
        <DecorativeBlob color="primary" size="md" position="top-right" opacity={0.3} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.25} />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 backdrop-blur">
            <Eye className="h-6 w-6" />
          </div>
          <div>
            <p className="text-sm uppercase tracking-wide text-white/80">Giám sát</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Dashboard giám sát</h1>
            <p className="mt-1 text-white/90">Tổng quan hoạt động của đội ngũ tham vấn viên</p>
          </div>
        </div>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
        {STATS.map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="cbt-stat-card">
              <div className="flex items-start justify-between">
                <div>
                  <div className="cbt-stat-card-label">{s.label}</div>
                  <div className="cbt-stat-card-value mt-1">
                    <Counter target={s.value} duration={1500} />
                  </div>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 ${s.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <Card>
        <CardContent className="p-6">
          <SectionHeading eyebrow="Cảnh báo" title="Cảnh báo gần đây" />
          <div className="cbt-stagger mt-4 space-y-2">
            {RECENT_ALERTS.map((a) => (
              <div
                key={a.id}
                className="flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-colors hover:bg-[var(--color-surface-2)]"
              >
                <AlertTriangle
                  className={`h-5 w-5 shrink-0 ${
                    a.level === 'high'
                      ? 'text-red-500'
                      : a.level === 'medium'
                        ? 'text-amber-500'
                        : 'text-sky-500'
                  }`}
                />
                <div className="flex-1">
                  <div className="text-sm font-semibold">{a.text}</div>
                  <div className="text-xs text-[var(--color-muted)]">{a.when}</div>
                </div>
                <span
                  className={`cbt-badge ${
                    a.level === 'high'
                      ? 'cbt-badge-high'
                      : a.level === 'medium'
                        ? 'cbt-badge-medium'
                        : 'cbt-badge-info'
                  }`}
                >
                  {a.level}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
