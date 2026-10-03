import { Activity, MessageSquare, TrendingUp } from 'lucide-react'

import { Card, CardContent, Counter, SectionHeading } from '@/components/ui'

const SESSION_KPIS = [
  { label: 'Tổng phiên tháng', value: 2580, icon: MessageSquare, color: 'text-brand-600' },
  { label: 'Phiên hoàn thành', value: 2374, icon: Activity, color: 'text-emerald-600' },
  { label: 'Tỷ lệ hoàn thành', value: 92, suffix: '%', icon: TrendingUp, color: 'text-amber-600' },
]

/**
 * @file AdminSessionsPage — sessions overview với design soul.
 */
export function AdminSessionsPage() {
  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Vận hành</h6>
        <h4>Quản lý <em>phiên</em></h4>
        <p>Tổng quan tất cả phiên trị liệu trong hệ thống.</p>
      </div>

      <div className="cbt-stagger grid gap-4 md:grid-cols-3">
        {SESSION_KPIS.map((k) => {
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
          <h2 className="text-lg font-bold">Tổng quan</h2>
          <p className="mt-2 text-sm text-[var(--color-muted)]">
            Tổng số phiên: <strong>2,580</strong> trong tháng qua. Trung bình mỗi ngày có khoảng 86 phiên,
            tỷ lệ hoàn thành ổn định ở mức 92%. Để xem chi tiết từng phiên, sử dụng bộ lọc nâng cao.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
