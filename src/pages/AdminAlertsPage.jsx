import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Filter,
  Heart,
  Shield,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react'

import {
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
  Select,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'

const ALERTS = [
  {
    id: 1,
    level: 'high',
    type: 'crisis',
    msg: 'KH c-203: PHQ-9 Q9 = 2, có flagged term "tự tử" trong chat',
    source: 'chat',
    ts: '2026-10-04T09:15:00',
    actionRequired: 'Gọi 115 / Tạo Safety Plan ngay',
    resolved: false,
  },
  {
    id: 2,
    level: 'high',
    type: 'phq9',
    msg: 'KH c-178: PHQ-9 score tăng từ 8 → 18 trong 1 tuần',
    source: 'intake',
    ts: '2026-10-04T08:30:00',
    actionRequired: 'Review ngay với therapist',
    resolved: false,
  },
  {
    id: 3,
    level: 'medium',
    type: 'supervision',
    msg: 'TVV #5 chưa review 5 note trong 3 ngày',
    source: 'system',
    ts: '2026-10-04T07:15:00',
    actionRequired: 'Nhắc nhở TVV',
    resolved: false,
  },
  {
    id: 4,
    level: 'medium',
    type: 'engagement',
    msg: 'KH c-145 chưa đăng nhập 7 ngày',
    source: 'system',
    ts: '2026-10-03T22:00:00',
    actionRequired: 'Gửi email nhắc nhở',
    resolved: false,
  },
  {
    id: 5,
    level: 'low',
    type: 'completion',
    msg: 'Tỷ lệ hoàn thành homework tuần giảm 8%',
    source: 'analytics',
    ts: '2026-10-03T10:00:00',
    actionRequired: 'Phân tích nguyên nhân',
    resolved: true,
  },
  {
    id: 6,
    level: 'low',
    type: 'system',
    msg: 'Backup database hoàn tất (8:00 sáng nay)',
    source: 'system',
    ts: '2026-10-04T08:00:00',
    actionRequired: null,
    resolved: true,
  },
]

const typeIcon = {
  crisis: Siren,
  phq9: Heart,
  supervision: Shield,
  engagement: Clock,
  completion: CheckCircle2,
  system: ShieldAlert,
}

const typeVariant = {
  crisis: 'destructive',
  phq9: 'destructive',
  supervision: 'warning',
  engagement: 'warning',
  completion: 'info',
  system: 'info',
}

export function AdminAlertsPage() {
  const [filter, setFilter] = useState('active')
  const filtered = ALERTS.filter((a) => {
    if (filter === 'active' && a.resolved) return false
    if (filter === 'resolved' && !a.resolved) return false
    return true
  })

  const crisisCount = ALERTS.filter((a) => a.level === 'high' && !a.resolved).length

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Vận hành</h6>
        <h4>Cảnh báo <em>hệ thống</em></h4>
        <p>Theo dõi các sự kiện quan trọng: crisis, PHQ-9 tăng cao, supervision gaps.</p>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">CRISIS active</span>
              <Siren className="h-4 w-4 text-red-500" />
            </div>
            <div className="text-2xl font-bold text-red-600">{crisisCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Tổng active</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold">{ALERTS.filter((a) => !a.resolved).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Đã xử lý</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600">{ALERTS.filter((a) => a.resolved).length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Audit trail</span>
              <Shield className="h-4 w-4 text-sky-500" />
            </div>
            <div className="text-2xl font-bold">{ALERTS.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex gap-2 p-3">
          <Filter className="h-4 w-4 text-[var(--color-muted)]" />
          {[
            { id: 'active', label: 'Đang active', count: ALERTS.filter((a) => !a.resolved).length },
            { id: 'resolved', label: 'Đã xử lý', count: ALERTS.filter((a) => a.resolved).length },
            { id: 'all', label: 'Tất cả', count: ALERTS.length },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`cbt-filter-pill ${filter === f.id ? 'active' : ''}`}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Alerts list */}
      <div className="cbt-stagger space-y-3">
        {filtered.map((a) => {
          const Icon = typeIcon[a.type] || AlertTriangle
          return (
            <Card
              key={a.id}
              className={`group overflow-hidden border-l-4 ${
                a.level === 'high'
                  ? 'border-red-500'
                  : a.level === 'medium'
                    ? 'border-amber-500'
                    : 'border-sky-500'
              } ${a.resolved ? 'opacity-60' : ''}`}
            >
              <CardContent className="flex items-start gap-4 p-4">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                    a.level === 'high'
                      ? 'bg-red-100 text-red-700'
                      : a.level === 'medium'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-sky-100 text-sky-700'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold">{a.msg}</p>
                  {a.actionRequired && (
                    <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs italic text-amber-800">
                      ⚡ Hành động: {a.actionRequired}
                    </p>
                  )}
                  <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-muted)]">
                    <Clock className="h-3 w-3" />
                    {formatDateTime(a.ts)}
                    <span>•</span>
                    <span>Source: {a.source}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant={typeVariant[a.type]}>{a.type}</Badge>
                  {!a.resolved && (
                    <Button variant="outline" size="sm">
                      <CheckCircle2 className="h-3 w-3" /> Resolve
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}