import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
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
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Input,
  Textarea,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAlerts, useAlertStats, useTriageAlert } from '@/features/alerts/data/useAlerts'
import { cn } from '@/lib/utils'

/**
 * @file SupervisorThreadsPage — editorial redesign (Phase 5B).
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
 *
 * ## Vì sao gọi `scope: 'clinical'`
 *
 * Luồng yêu cầu kết nối cũng ghi alert (`type='connection_request'`, ...) để
 * đẩy thông báo. Đó **không phải** cảnh báo an toàn — cùng dữ liệu đã có màn
 * hình riêng ở `/supervisor/queue`. Nếu trang này đọc toàn bộ `alerts`,
 * supervisor thấy một yêu cầu ở 2 nơi và số "chờ xử lý" bị thổi lên. BE lọc
 * bằng `scope=clinical` (xem `alerts/domain/alertScope.ts`), FE không tự lọc
 * để cursor phân trang không bị lệch.
 */
const severityMeta = {
  high: { label: 'Khủng hoảng', color: 'destructive', icon: ShieldAlert },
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
  const [tab, setTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [draft, setDraft] = useState('')
  const push = useToastStore((s) => s.push)
  const triage = useTriageAlert()

  const { alerts, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useAlerts({
    status: tab === 'all' ? undefined : tab,
    scope: 'clinical',
  })

  // Số đếm lấy từ BE — đếm client-side trên danh sách đã phân trang chỉ
  // phản ánh các trang đã tải, không phải tổng thật. `scope` phải khớp danh
  // sách, nếu không tab ghi số của cả tập (gồm yêu cầu kết nối) trong khi
  // danh sách đã lọc bỏ chúng.
  const { data: alertStats } = useAlertStats({ scope: 'clinical' })

  const filtered = alerts.filter((a) => {
    const haystack = `${a.title ?? ''} ${a.description ?? ''} ${a.clientId ?? ''}`.toLowerCase()
    return !search || haystack.includes(search.toLowerCase())
  })

  const selected = filtered.find((a) => a.id === selectedId) || filtered[0] || null

  const crisisCount = alertStats?.bySeverity?.high ?? 0
  const mediumCount = alertStats?.bySeverity?.medium ?? 0
  const lowCount = alertStats?.bySeverity?.low ?? 0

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
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Triage"
        em="cảnh báo"
        description="Cảnh báo khủng hoảng từ phát hiện ngôn ngữ trong chat và do tham vấn viên tạo khi gặp bệnh nhân."
      />

      {/* Stats — editorial 3-up */}
      <EditorialSection eyebrow="Hai." title="Phân bố theo mức độ" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-3">
          {[
            {
              value: crisisCount,
              caption: 'Khủng hoảng',
              severity: crisisCount > 0 ? 'severe' : null,
              Icon: ShieldAlert,
            },
            {
              value: mediumCount,
              caption: 'Cảnh báo',
              severity: mediumCount > 0 ? 'moderate' : null,
              Icon: AlertTriangle,
            },
            {
              value: lowCount,
              caption: 'Theo dõi',
              Icon: CheckCircle2,
              severity: null,
            },
          ].map((s) => {
            const Icon = s.Icon
            return (
              <div
                key={s.caption}
                className="ed-rise text-center"
                style={{ animationDelay: '140ms' }}
              >
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat value={s.value} caption={s.caption} severity={s.severity} />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Tab + search */}
      <EditorialSection eyebrow="Ba." title="Danh sách cảnh báo" animationDelay={220}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <EditorialTabBar
            tabs={[
              { id: 'pending', label: 'Chờ xử lý' },
              { id: 'acknowledged', label: 'Đã tiếp nhận' },
              { id: 'resolved', label: 'Đã xử lý' },
              { id: 'all', label: 'Tất cả' },
            ]}
            active={tab}
            onChange={setTab}
          />
          <div className="relative min-w-[200px] flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Tìm theo nội dung..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 pl-10 text-[13px]"
            />
          </div>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <EditorialEmpty eyebrow="Tải..." message="Đang lấy cảnh báo." />
          ) : filtered.length === 0 ? (
            <EditorialEmpty eyebrow="Yên." message="Không có cảnh báo nào ở trạng thái này." />
          ) : (
            <div className="grid gap-4 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <EditorialRowList
                  stagger={240}
                  increment={50}
                  scroll="Danh sách cảnh báo"
                  onLoadMore={fetchNextPage}
                  hasMore={hasNextPage}
                  isLoadingMore={isFetchingNextPage}
                >
                  {filtered.map((a) => {
                    const meta = severityMeta[a.severity] ?? severityMeta.low
                    const Icon = meta.icon
                    const isSelected = selected?.id === a.id
                    return (
                      <EditorialRow
                        key={a.id}
                        interactive
                        onClick={() => {
                          setSelectedId(a.id)
                          setDraft(a.resolutionNotes ?? '')
                        }}
                        className={cn(
                          'cursor-pointer',
                          isSelected
                            ? 'border-brand-400 bg-brand-50/40 hover:border-brand-500'
                            : a.severity === 'high'
                              ? 'hover:border-rose-300'
                              : a.severity === 'medium'
                                ? 'hover:border-amber-300'
                                : '',
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <Icon
                            className={cn(
                              'mt-0.5 h-4 w-4 shrink-0',
                              a.severity === 'high'
                                ? 'text-rose-600'
                                : a.severity === 'medium'
                                  ? 'text-amber-600'
                                  : 'text-sky-600',
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="truncate text-[14px] font-medium text-slate-900"
                                style={{ fontFamily: 'var(--font-serif)' }}
                              >
                                {a.title || 'Cảnh báo'}
                              </span>
                              {a.status === 'pending' && (
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                                  aria-label="Chờ xử lý"
                                />
                              )}
                            </div>
                            {a.clientId && (
                              <div className="truncate text-[11px] text-slate-400">
                                {a.clientId}
                              </div>
                            )}
                            {a.description && (
                              <p className="mt-1 line-clamp-2 text-[12px] text-slate-600">
                                {a.description}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
                              <Clock className="h-3 w-3" />
                              <span>{formatDateTime(a.triggeredAt ?? a.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                      </EditorialRow>
                    )
                  })}
                </EditorialRowList>
              </div>

              <div className="lg:col-span-3">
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
                  <EditorialEmpty
                    eyebrow="Mới."
                    message="Chọn cảnh báo để xem chi tiết và xử lý."
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </EditorialSection>
    </div>
  )
}

function AlertDetail({ alert, draft, setDraft, onAcknowledge, onResolve, onDismiss, busy }) {
  const meta = severityMeta[alert.severity] ?? severityMeta.low
  const Icon = meta.icon
  const closed = alert.status === 'resolved' || alert.status === 'dismissed'

  return (
    <div className="ed-rise space-y-6" style={{ animationDelay: '300ms' }}>
      <div className="flex items-start gap-4">
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
            alert.severity === 'high'
              ? 'bg-rose-100 text-rose-700'
              : alert.severity === 'medium'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-sky-100 text-sky-700',
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div
            className="text-[22px] font-medium text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {alert.title || 'Cảnh báo'}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
            <Badge variant={meta.color}>{meta.label}</Badge>
            <span>{formatDateTime(alert.triggeredAt ?? alert.createdAt)}</span>
            <span>·</span>
            <span>{STATUS_LABEL[alert.status] ?? alert.status}</span>
          </div>
        </div>
      </div>

      {alert.severity === 'high' && (
        <Alert variant="crisis">
          <strong>PHÁT HIỆN KHỦNG HOẢNG.</strong> Cần xem lại ngay lập tức và liên hệ bệnh nhân.
        </Alert>
      )}

      {alert.description && (
        <div className="border-l border-brand-200 bg-brand-50/50 px-4 py-3 text-[14px] leading-relaxed text-slate-700">
          <Bot className="mr-1.5 inline h-3.5 w-3.5 text-slate-400" />
          {alert.description}
        </div>
      )}

      {alert.clientId && (
        <p className="text-[12px] text-slate-500">
          Bệnh nhân liên quan:{' '}
          <span
            className="font-mono text-slate-700"
            style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
          >
            {alert.clientId}
          </span>
        </p>
      )}

      <div className="border-t border-slate-200 pt-4">
        <div className="mb-2 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
          Triage
        </div>
        <div className="mb-1 text-[14px] font-medium text-slate-900">Ghi chú xử lý</div>
        {alert.resolutionNotes && !draft && (
          <EditorialCallout tone="emerald" label="Note đã lưu" message={alert.resolutionNotes} />
        )}
        <Textarea
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ghi chú xử lý cảnh báo này... (bắt buộc khi đóng)"
          disabled={closed}
        />
        {!closed ? (
          <div className="mt-3 flex flex-wrap justify-end gap-2">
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
          <div className="mt-3 flex items-center justify-end gap-1 text-[13px] text-emerald-700">
            <TrendingDown className="h-4 w-4" />
            Đã đóng — có ghi nhận trong audit trail
          </div>
        )}
      </div>
    </div>
  )
}
