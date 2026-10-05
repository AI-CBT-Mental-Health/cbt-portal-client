import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileQuestion,
  Filter,
  Heart,
  MessageSquare,
  Shield,
  ShieldAlert,
  Siren,
} from 'lucide-react'
import { useState } from 'react'

import { Badge, Card, CardContent } from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAlerts } from '@/features/alerts/data/useAlerts'

const STATUS_LABEL = {
  pending: 'Chờ xử lý',
  acknowledged: 'Đã tiếp nhận',
  resolved: 'Đã xử lý',
  dismissed: 'Đã bỏ qua',
}

/** Icon + màu theo `severity` — đây là trường duy nhất BE bảo đảm có mặt. */
const SEVERITY_UI = {
  high: {
    icon: Siren,
    border: 'border-l-red-500',
    chip: 'bg-red-100 text-red-700',
    badge: 'destructive',
    label: 'CRISIS',
  },
  medium: {
    icon: AlertTriangle,
    border: 'border-l-amber-500',
    chip: 'bg-amber-100 text-amber-700',
    badge: 'warning',
    label: 'Cảnh báo',
  },
  low: {
    icon: Shield,
    border: 'border-l-sky-500',
    chip: 'bg-sky-100 text-sky-700',
    badge: 'info',
    label: 'Theo dõi',
  },
}

/** Gợi ý hành động theo loại alert — không phải dữ liệu từ server. */
const TYPE_ICON = {
  crisis: Siren,
  chat_risk: MessageSquare,
  phq9: Heart,
  supervision: Shield,
  engagement: Clock,
  completion: CheckCircle2,
  quiz: FileQuestion,
}

const TYPE_ACTION = {
  crisis: 'Liên hệ bệnh nhân ngay, đảm bảo đã nhận hotline 111/115, tạo Safety Plan',
  chat_risk: 'Review nội dung chat và liên hệ bệnh nhân trong 24h',
  phq9: 'Review kết quả với tham vấn viên phụ trách',
  supervision: 'Nhắc nhở tham vấn viên review ghi chú',
  engagement: 'Gửi nhắc nhở bệnh nhân',
}

/**
 * @file AdminAlertsPage — theo dõi cảnh báo toàn hệ thống.
 *
 * Nguồn: `GET /alerts` (cùng bảng mà `POST /crisis/detect` và tham vấn viên ghi
 * vào). Trước đây là 6 alert ghi cứng trong component — trong đó có "KH c-203:
 * PHQ-9 Q9 = 2" và "KH c-145 chưa đăng nhập 7 ngày", tức là các bệnh nhân **không
 * tồn tại** được trình bày như sự thật trên màn hình quản trị.
 *
 * Trang này chỉ đọc; thao tác triage ( acknowledge / resolve / dismiss ) nằm ở
 * `/supervisor/threads` vì BE giới hạn `PATCH /alerts/:id` cho supervisor + admin.
 */
export function AdminAlertsPage() {
  const [filter, setFilter] = useState('pending')
  const { data, isLoading } = useAlerts({})
  const alerts = data?.alerts || []

  const filtered = alerts.filter((a) => (filter === 'all' ? true : a.status === filter))

  const activeCount = alerts.filter((a) => a.status === 'pending').length
  const crisisCount = alerts.filter((a) => a.severity === 'high' && a.status === 'pending').length
  const closedCount = alerts.filter(
    (a) => a.status === 'resolved' || a.status === 'dismissed',
  ).length

  const stats = [
    { label: 'CRISIS active', value: crisisCount, icon: Siren, color: 'text-red-600' },
    { label: 'Chờ xử lý', value: activeCount, icon: AlertTriangle, color: 'text-amber-600' },
    { label: 'Đã đóng', value: closedCount, icon: CheckCircle2, color: 'text-emerald-600' },
    { label: 'Tổng cảnh báo', value: alerts.length, icon: ShieldAlert, color: 'text-sky-600' },
  ]

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Vận hành</h6>
        <h4>Cảnh báo <em>hệ thống</em></h4>
        <p>Theo dõi các sự kiện quan trọng: crisis, phát hiện ngôn ngữ trong chat, PHQ-9 tăng cao.</p>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon
          return (
            <Card key={s.label}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-muted)]">{s.label}</span>
                  <Icon className={`h-4 w-4 ${s.color}`} />
                </div>
                <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap gap-2 p-3">
          <Filter className="h-4 w-4 text-[var(--color-muted)]" />
          {[
            { id: 'pending', label: 'Chờ xử lý' },
            { id: 'acknowledged', label: 'Đã tiếp nhận' },
            { id: 'resolved', label: 'Đã xử lý' },
            { id: 'all', label: 'Tất cả' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`cbt-filter-pill ${filter === f.id ? 'active' : ''}`}
            >
              {f.label}
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Alerts list */}
      {isLoading ? (
        <p className="text-center text-sm text-[var(--color-muted)]">Đang tải...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <p className="text-sm font-bold">Không có cảnh báo nào</p>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              Trạng thái này không có sự kiện nào được ghi nhận.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="cbt-stagger space-y-3">
          {filtered.map((a) => {
            const ui = SEVERITY_UI[a.severity] ?? SEVERITY_UI.low
            const TypeIcon = TYPE_ICON[a.type] ?? ShieldAlert
            const closed = a.status === 'resolved' || a.status === 'dismissed'
            const action = TYPE_ACTION[a.type]

            return (
              <Card key={a.id} className={`overflow-hidden border-l-4 ${ui.border} ${closed ? 'opacity-60' : ''}`}>
                <CardContent className="flex items-start gap-4 p-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ui.chip}`}>
                    <ui.icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{a.title}</p>
                    {a.description && <p className="mt-1 text-xs">{a.description}</p>}
                    {a.clientId && (
                      <p className="mt-1 text-xs text-[var(--color-muted)]">
                        Bệnh nhân: <span className="font-mono">{a.clientId}</span>
                      </p>
                    )}
                    {action && !closed && (
                      <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-xs italic text-amber-800">
                        ⚡ Gợi ý: {action}
                      </p>
                    )}
                    {a.resolutionNotes && (
                      <p className="mt-1 rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-800">
                        Xử lý: {a.resolutionNotes}
                      </p>
                    )}
                    <div className="mt-1 flex items-center gap-2 text-xs text-[var(--color-muted)]">
                      <Clock className="h-3 w-3" />
                      {formatDateTime(a.triggeredAt ?? a.createdAt)}
                      <span>•</span>
                      <span>{STATUS_LABEL[a.status] ?? a.status}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge variant={ui.badge}>{ui.label}</Badge>
                    <Badge variant="info">
                      <TypeIcon className="mr-1 inline h-3 w-3" />
                      {a.type}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}