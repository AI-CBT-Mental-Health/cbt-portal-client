import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react'
import { useId, useState } from 'react'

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
  Label,
  Skeleton,
  Textarea,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAlerts, useAlertStats, useTriageAlert } from '@/features/alerts/data/useAlerts'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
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
/**
 * Nhân vật chính: cảnh báo đang được chọn — khung chi tiết (2/3 bên phải)
 * là nơi giám sát viên ra quyết định; danh sách bên trái chỉ để chọn.
 */
const severityMeta = {
  high: {
    label: 'Khủng hoảng',
    color: 'danger',
    icon: ShieldAlert,
    tone: 'text-rose-600',
    chip: 'bg-rose-600/10 text-rose-700',
  },
  medium: {
    label: 'Cảnh báo',
    color: 'warning',
    icon: AlertTriangle,
    tone: 'text-amber-600',
    chip: 'bg-amber-500/15 text-amber-700',
  },
  low: {
    label: 'Theo dõi',
    color: 'info',
    icon: Eye,
    tone: 'text-sky-600',
    chip: 'bg-sky-500/10 text-sky-700',
  },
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
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Triage"
        em="cảnh báo"
        description="Cảnh báo khủng hoảng từ phát hiện ngôn ngữ trong chat và do tham vấn viên tạo khi gặp bệnh nhân."
      />

      <section
        className="ed-rise grid grid-cols-3 gap-3 sm:gap-4"
        style={{ animationDelay: '80ms' }}
        aria-label="Phân bố theo mức độ"
      >
        <EditorialStat
          icon={ShieldAlert}
          value={crisisCount}
          caption="Khủng hoảng"
          severity={crisisCount > 0 ? 'severe' : null}
        />
        <EditorialStat
          icon={AlertTriangle}
          value={mediumCount}
          caption="Cảnh báo"
          severity={mediumCount > 0 ? 'moderate' : null}
        />
        <EditorialStat icon={CheckCircle2} value={lowCount} caption="Theo dõi" />
      </section>

      <EditorialSection title="Danh sách cảnh báo" animationDelay={160}>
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
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <Input
              type="search"
              aria-label="Tìm cảnh báo"
              placeholder="Tìm theo nội dung"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 rounded-full border-0 bg-slate-900/[0.05] pl-9 text-[13px]"
            />
          </div>
        </div>

        <div className="mt-6">
          {isLoading ? (
            <div
              className="grid gap-4 lg:grid-cols-5"
              aria-busy="true"
              aria-label="Đang lấy cảnh báo"
            >
              <Skeleton className="h-72 rounded-2xl lg:col-span-2" />
              <Skeleton className="h-72 rounded-2xl lg:col-span-3" />
            </div>
          ) : filtered.length === 0 ? (
            <EditorialEmpty
              icon={ShieldCheck}
              eyebrow="Không có cảnh báo"
              message="Không có cảnh báo nào ở trạng thái này."
            />
          ) : (
            <div className="grid items-start gap-4 lg:grid-cols-5">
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
                      <EditorialRow key={a.id} className="!p-0">
                        <Button
                          variant="ghost"
                          aria-pressed={isSelected}
                          onClick={() => {
                            setSelectedId(a.id)
                            setDraft(a.resolutionNotes ?? '')
                          }}
                          className={cn(
                            'h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-none px-4 py-3.5 text-left font-normal active:scale-100 sm:px-5',
                            isSelected
                              ? 'bg-brand-600/[0.07] hover:bg-brand-600/10'
                              : 'hover:bg-slate-900/[0.035]',
                          )}
                        >
                          <Icon className={cn('mt-0.5 shrink-0', meta.tone)} aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-[15px] font-semibold text-slate-900">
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
                              <div className="truncate text-xs text-slate-400">{a.clientId}</div>
                            )}
                            {a.description && (
                              <p className="mt-1 line-clamp-2 text-[13px] text-slate-600">
                                {a.description}
                              </p>
                            )}
                            <div className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                              <Clock className="!size-3" aria-hidden="true" />
                              <span>{formatDateTime(a.triggeredAt ?? a.createdAt)}</span>
                            </div>
                          </div>
                        </Button>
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
                  <EditorialEmpty icon={Eye} message="Chọn cảnh báo để xem chi tiết và xử lý." />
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

  const notesId = useId()

  return (
    <article
      className="cbt-surface ed-rise space-y-6 p-6 lg:sticky lg:top-6"
      style={{ animationDelay: '240ms' }}
      aria-label="Chi tiết cảnh báo"
    >
      <header className="flex items-start gap-4">
        <div
          className={cn(
            'flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl',
            meta.chip,
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl font-bold leading-tight tracking-[-0.02em] text-slate-900">
            {alert.title || 'Cảnh báo'}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-500">
            <Badge variant={meta.color}>{meta.label}</Badge>
            <span>{formatDateTime(alert.triggeredAt ?? alert.createdAt)}</span>
            <span aria-hidden="true">·</span>
            <span>{STATUS_LABEL[alert.status] ?? alert.status}</span>
          </div>
        </div>
      </header>

      {alert.severity === 'high' && (
        <Alert variant="crisis" role="alert">
          <strong>Phát hiện khủng hoảng.</strong> Cần xem lại ngay và liên hệ bệnh nhân.
        </Alert>
      )}

      {alert.description && (
        <div className="flex gap-2.5 rounded-2xl bg-slate-900/[0.03] px-4 py-3 text-[15px] leading-relaxed text-slate-700">
          <Bot className="mt-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <p>{alert.description}</p>
        </div>
      )}

      {alert.clientId && (
        <p className="text-[13px] text-slate-500">
          Bệnh nhân liên quan: <span className="font-mono text-slate-700">{alert.clientId}</span>
        </p>
      )}

      {!closed && (
        <ContextAssistant
          capability="safety"
          clientId={alert.clientId || undefined}
          contextVersion={alert.id}
          title="Soạn nháp ghi chú xử lý cùng AI"
          allowSharedText
          onAccept={setDraft}
        />
      )}

      <div className="space-y-3 border-t border-slate-900/[0.06] pt-5">
        <Label htmlFor={notesId} className="text-[15px] font-semibold text-slate-900">
          Ghi chú xử lý
        </Label>
        {alert.resolutionNotes && !draft && (
          <EditorialCallout tone="emerald" label="Ghi chú đã lưu" message={alert.resolutionNotes} />
        )}
        <Textarea
          id={notesId}
          rows={3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ghi chú xử lý cảnh báo này (bắt buộc khi đóng)"
          disabled={closed}
        />
        {!closed ? (
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="ghost" className="rounded-full" onClick={onDismiss} disabled={busy}>
              Bỏ qua
            </Button>
            <Button variant="tinted" onClick={onAcknowledge} disabled={busy}>
              Tiếp nhận
            </Button>
            <Button variant="brand" className="rounded-full" onClick={onResolve} disabled={busy}>
              <Save aria-hidden="true" /> Đánh dấu đã xử lý
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-end gap-1.5 text-[13px] font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Đã đóng, có ghi nhận trong audit trail
          </div>
        )}
      </div>
    </article>
  )
}
