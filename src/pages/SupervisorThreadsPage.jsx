import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Save,
  Search,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAlerts, useTriageAlert } from '@/features/alerts/data/useAlerts'

/**
 * @file SupervisorThreadsPage — bảng triage cảnh báo khủng hoảng.
 *
 * Nguồn: `GET /alerts` — cùng một bảng `alerts` mà `POST /crisis/detect` ghi vào
 * khi phát hiện ngôn ngữ khủng hoảng trong chat, cùng các alert tham vấn viên tạo
 * tay khi gặp bệnh nhân.
 *
 * Trước đây trang này dựng 4 thread giả trong component với nội dung tin nhắn
 * bịa ("mình nghĩ đến việc tự tử nhiều hơn tuần trước") và ghi chú giám sát vào
 * `localStorage`. Hệ quả nặng nhất: cảnh báo khủng hoảng **thật** từ bệnh nhân đang
 * diễn ra không xuất hiện ở bất kỳ đâu — và người giám sát tin vào những dòng
 * không tồn tại.
 *
 * Thao tác triage ghi thật qua `PATCH /alerts/:id` nên có audit trail ai đã xử lý.
 */
const severityMeta = {
  high: { label: 'CRISIS', color: 'destructive', icon: ShieldAlert },
  medium: { label: 'Cảnh báo', color: 'warning', icon: AlertTriangle },
  low: { label: 'Theo dõi', color: 'info', icon: Eye },
}

const STATUS_LABEL = {
  pending: 'Chờ xử lý',
  acknowledged: 'Đã tiếp nhận',
  resolved: 'Đã xử lý',
  dismissed: 'Đã bỏ qua',
}

export function SupervisorThreadsPage() {
  const [filter, setFilter] = useState('pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState('')
  const push = useToastStore((s) => s.push)
  const triage = useTriageAlert()

  const { data, isLoading } = useAlerts({ status: filter === 'all' ? undefined : filter })
  const alerts = data?.alerts || []

  const filtered = alerts.filter((a) => {
    const haystack = `${a.title ?? ''} ${a.description ?? ''} ${a.clientId ?? ''}`.toLowerCase()
    return !search || haystack.includes(search.toLowerCase())
  })

  const selected = filtered.find((a) => a.id === selectedId) || filtered[0] || null

  const crisisCount = alerts.filter((a) => a.severity === 'high').length
  const mediumCount = alerts.filter((a) => a.severity === 'medium').length

  const closeAlert = (status) => {
    if (!selected) return
    // BE từ chối `resolved`/`dismissed` khi thiếu resolutionNotes — đóng alert
    // không ghi ai chịu trách nhiệm sẽ mất dấu vết trong hồ sơ điều trị.
    const notes = status === 'acknowledged' ? draft.trim() || 'Đã tiếp nhận' : draft.trim()
    if (status !== 'acknowledged' && !notes) {
      push('error', 'Cần ghi chú xử lý trước khi đóng cảnh báo')
      return
    }

    triage.mutate(
      { id: selected.id, status, resolutionNotes: notes },
      {
        onSuccess: () => {
          setSelectedId(null)
          setDraft('')
          push('success', 'Đã cập nhật cảnh báo')
        },
        onError: (err) => push('error', err?.message || 'Không cập nhật được cảnh báo'),
      },
    )
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Giám sát</h6>
        <h4>Triage <em>cảnh báo</em></h4>
        <p>
          Cảnh báo khủng hoảng từ phát hiện ngôn ngữ trong chat và do tham vấn viên
          tạo khi gặp bệnh nhân.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">CRISIS</span>
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </div>
            <div className="text-2xl font-bold text-red-600">{crisisCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Cảnh báo</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600">{mediumCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Theo dõi</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600">
              {alerts.length - crisisCount - mediumCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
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
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <Input
              placeholder="Tìm theo nội dung cảnh báo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Danh sách */}
        <div className="space-y-2 lg:col-span-1">
          {isLoading ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Đang tải...</p>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="p-6 text-center text-sm text-[var(--color-muted)]">
                Không có cảnh báo nào ở trạng thái này.
              </CardContent>
            </Card>
          ) : (
            filtered.map((a) => {
              const meta = severityMeta[a.severity] ?? severityMeta.low
              const Icon = meta.icon
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(a.id)
                    setDraft(a.resolutionNotes ?? '')
                  }}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selected?.id === a.id
                      ? 'border-brand-500 bg-brand-50'
                      : a.severity === 'high'
                        ? 'border-red-300 bg-red-50'
                        : a.severity === 'medium'
                          ? 'border-amber-300 bg-amber-50'
                          : 'border-[var(--color-border)] hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate text-sm font-bold">{a.title || 'Cảnh báo'}</span>
                        {a.status === 'pending' && (
                          <span className="h-2 w-2 rounded-full bg-red-500" aria-label="Chờ xử lý" />
                        )}
                      </div>
                      {a.clientId && (
                        <div className="truncate text-xs text-[var(--color-muted)]">
                          Bệnh nhân: {a.clientId}
                        </div>
                      )}
                      {a.description && (
                        <p className="mt-1 line-clamp-2 text-xs">{a.description}</p>
                      )}
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge variant={meta.color} className="text-[10px]">
                          <Icon className="mr-1 inline h-3 w-3" />
                          {meta.label}
                        </Badge>
                        <span className="text-[10px] text-[var(--color-muted)]">
                          <Clock className="inline h-3 w-3" /> {formatDateTime(a.triggeredAt ?? a.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Chi tiết */}
        <div className="lg:col-span-2">
          {selected ? (
            <AlertDetail
              alert={selected}
              draft={draft}
              setDraft={setDraft}
              onAcknowledge={() => closeAlert('acknowledged')}
              onResolve={() => closeAlert('resolved')}
              onDismiss={() => closeAlert('dismissed')}
              busy={triage.isPending}
            />
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-[var(--color-muted)]">
                Chọn cảnh báo để xem chi tiết
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function AlertDetail({
  alert,
  draft,
  setDraft,
  onAcknowledge,
  onResolve,
  onDismiss,
  busy,
}) {
  const meta = severityMeta[alert.severity] ?? severityMeta.low
  const Icon = meta.icon
  const closed = alert.status === 'resolved' || alert.status === 'dismissed'

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold">{alert.title || 'Cảnh báo'}</h3>
              <p className="text-xs text-[var(--color-muted)]">
                {formatDateTime(alert.triggeredAt ?? alert.createdAt)} ·{' '}
                {STATUS_LABEL[alert.status] ?? alert.status}
              </p>
            </div>
          </div>
          <Badge variant={meta.color}>
            <Icon className="mr-1 inline h-3 w-3" /> {meta.label}
          </Badge>
        </div>

        {alert.severity === 'high' && (
          <Alert variant="crisis">
            <strong>CRISIS DETECTED.</strong> Cần review ngay lập tức và liên hệ bệnh nhân.
          </Alert>
        )}

        {alert.description ? (
          <div className="rounded-lg bg-brand-50 p-4 text-sm">
            <Bot className="mr-1 inline h-3.5 w-3.5" />
            {alert.description}
          </div>
        ) : null}

        {alert.clientId && (
          <p className="text-xs text-[var(--color-muted)]">
            Bệnh nhân liên quan: <span className="font-mono">{alert.clientId}</span>
          </p>
        )}

        {/* Ghi chú + triage */}
        <div className="space-y-2 border-t pt-4">
          <SectionHeading eyebrow="Triage" title="Ghi chú xử lý" />
          {alert.resolutionNotes && !draft && (
            <div className="rounded-lg bg-emerald-50 p-3 text-sm">
              <strong>Note đã lưu:</strong> {alert.resolutionNotes}
            </div>
          )}
          <Textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ghi chú xử lý cảnh báo này... (bắt buộc khi đóng)"
            disabled={closed}
          />
          {!closed ? (
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" onClick={onAcknowledge} disabled={busy}>
                Tiếp nhận
              </Button>
              <Button variant="outline" onClick={onDismiss} disabled={busy}>
                Bỏ qua
              </Button>
              <Button variant="brand" onClick={onResolve} disabled={busy}>
                <Save className="h-4 w-4" /> Đánh dấu đã xử lý
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-1 text-sm text-emerald-600">
              <TrendingDown className="h-4 w-4" />
              Đã đóng — có ghi nhận trong audit trail
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}