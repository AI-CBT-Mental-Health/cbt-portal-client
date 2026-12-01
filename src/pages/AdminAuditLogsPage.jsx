/**
 * @file AdminAuditLogsPage — Lịch sử hoạt động toàn hệ thống (admin).
 *
 * Route: /admin/audit-logs
 * Auth : admin only
 *
 * Editorial pattern (đồng bộ AdminUsersPage / AdminAlertsPage):
 *   - wrapper `mx-auto max-w-4xl space-y-10`
 *   - EditorialHero eyebrow/title/em/description
 *   - EditorialSection có eyebrow + meta slot cho counter + animate delay
 *   - Input shadcn component (không input HTML thuần)
 *   - Card list trong khung cuộn (AuditLogCard), tone màu theo nhóm rủi ro
 *
 * Filter: actorId (text), action (select), entity (select), date range.
 * Actions (gắn góc phải hero): xuất CSV + xoá log cũ → confirm modal.
 *
 * Server pagination and ScrollView keep large audit histories accessible.
 * Metadata is expanded on demand.
 */
import { useQueryClient } from '@tanstack/react-query'
import { ChevronRight, Download, Info, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EditorialEmpty,
  EditorialHero,
  EditorialSection,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { DatePicker } from '@/components/ui/date-picker'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  useAuditLogs,
  useExportAuditLog,
  usePurgeAuditLog,
} from '@/features/admin/data/useAuditLogs'
import { actionLabel, entityLabel, isKnownAction } from '@/features/admin/domain/auditLabels'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'
import { todayRange } from '@/shared/dateRange'

/** Action phổ biến — liệt kê thủ công để người dùng chọn nhanh từ dropdown. */
const COMMON_ACTIONS = [
  'login',
  'logout',
  'update_user',
  'create_user',
  'delete_user',
  'purge_audit_logs',
  'create_handout',
  'update_handout',
  'delete_handout',
  'create_question',
  'update_question',
  'delete_question',
]

const COMMON_ENTITIES = ['user', 'handout', 'question', 'curriculum', 'article']

/** Rows fetched per server page. */
const FETCH_LIMIT = 50

export function AdminAuditLogsPage() {
  const qc = useQueryClient()
  const push = useToastStore((s) => s.push)

  // Filter state
  const [actorId, setActorId] = useState('')
  const [action, setAction] = useState('')
  const [entity, setEntity] = useState('')
  const [range, setRange] = useState(todayRange)
  const { from, to } = range
  const [pageState, setPage] = useState({ key: '', page: 1 })
  const [pageSize, setPageSize] = useState(FETCH_LIMIT)
  const filterKey = JSON.stringify({ actorId, action, entity, from, to, pageSize })
  const page = pageState.key === filterKey ? pageState.page : 1

  const filters = {
    ...(actorId.trim() ? { actorQuery: actorId.trim() } : {}),
    ...(action ? { action } : {}),
    ...(entity ? { entity } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    limit: pageSize,
    page,
  }

  const { data, isLoading, isFetching, refetch } = useAuditLogs(filters)
  const logs = data?.auditLogs || []
  /** `count` = tổng số bản ghi khớp filter, đã lớn hơn `logs.length`. */
  const total = data?.count ?? 0

  const exportLog = useExportAuditLog({ from, to })
  const purgeLog = usePurgeAuditLog()

  const [showPurgeModal, setShowPurgeModal] = useState(false)
  const [purgeBefore, setPurgeBefore] = useState('')

  const handlePurge = () => {
    if (!purgeBefore) return
    purgeLog.mutate(
      { before: purgeBefore },
      {
        onSuccess: (result) => {
          push('success', `Đã xoá ${result?.deletedCount ?? 0} bản ghi.`)
          setShowPurgeModal(false)
          qc.invalidateQueries({ queryKey: ['audit'] })
        },
        onError: (err) => {
          push('error', err?.message ?? 'Xoá thất bại.')
        },
      },
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Audit"
        em="logs"
        description="Ai làm gì, khi nào, từ đâu. Toàn bộ hoạt động ghi vào hệ thống."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="tinted" size="sm" onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw className={cn(isFetching && 'animate-spin')} aria-hidden="true" />
              {isFetching ? 'Đang tải' : 'Làm mới'}
            </Button>
            <Button
              variant="tinted"
              size="sm"
              onClick={() => exportLog.mutate()}
              disabled={isLoading}
            >
              <Download aria-hidden="true" /> Xuất CSV
            </Button>
            <Button variant="destructive-tinted" size="sm" onClick={() => setShowPurgeModal(true)}>
              <Trash2 aria-hidden="true" /> Xoá log cũ
            </Button>
          </div>
        }
      />

      <EditorialSection title="Bộ lọc" divider={false} animationDelay={120}>
        <div className="cbt-surface grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
          <FilterField id="audit-filter-actor" label="Người thực hiện">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <Input
                id="audit-filter-actor"
                type="text"
                value={actorId}
                onChange={(e) => setActorId(e.target.value)}
                placeholder="Họ tên, UUID, biệt danh, @mã"
                className="pl-9"
              />
            </div>
          </FilterField>

          <FilterField id="audit-filter-action" label="Hành động">
            <OptionSelect
              id="audit-filter-action"
              value={action}
              onChange={setAction}
              options={COMMON_ACTIONS}
              labelFn={actionLabel}
            />
          </FilterField>

          <FilterField id="audit-filter-entity" label="Đối tượng">
            <OptionSelect
              id="audit-filter-entity"
              value={entity}
              onChange={setEntity}
              options={COMMON_ENTITIES}
              labelFn={entityLabel}
            />
          </FilterField>

          <FilterField id="audit-filter-range" label="Khoảng thời gian">
            <DateRangePicker id="audit-filter-range" value={range} onChange={setRange} />
          </FilterField>
        </div>
      </EditorialSection>

      {/* List — cuộn trong khung cố định, không kéo dài trang */}
      <EditorialSection
        title="Danh sách"
        divider={false}
        meta={
          logs.length > 0
            ? `${logs.length.toLocaleString('vi-VN')} / ${total.toLocaleString('vi-VN')}`
            : `${total.toLocaleString('vi-VN')}`
        }
        animationDelay={220}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang đọc audit log." />
        ) : logs.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Không có bản ghi nào khớp với bộ lọc hiện tại."
          />
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-500">
              Trang {page} / {Math.max(1, Math.ceil(total / pageSize))} ·{' '}
              {total.toLocaleString('vi-VN')} bản ghi
            </p>
            <ScrollView
              key={`${filterKey}-${page}`}
              label="Danh sách audit log"
              height="min(70vh, 640px)"
              items={logs}
              renderPage={(pageLogs) => (
                <ul className="cbt-surface divide-y divide-slate-900/[0.06]">
                  {pageLogs.map((log) => (
                    <AuditLogCard key={log.id} log={log} />
                  ))}
                </ul>
              )}
            />
            <ListPagination
              page={page}
              total={total}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPageChange={(next) => setPage({ key: filterKey, page: next })}
              isFetching={isFetching}
            />
          </>
        )}
      </EditorialSection>

      <Dialog open={showPurgeModal} onOpenChange={setShowPurgeModal}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Xoá log cũ</DialogTitle>
            <DialogDescription>
              Toàn bộ bản ghi audit log cũ hơn ngày chọn sẽ bị xoá. Thao tác này{' '}
              <strong className="text-slate-900">không thể hoàn tác</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="audit-purge-before">Xoá log cũ hơn ngày</Label>
            <DatePicker
              id="audit-purge-before"
              label="Xóa log trước ngày"
              value={purgeBefore}
              onChange={setPurgeBefore}
            />
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              className="rounded-full"
              onClick={() => setShowPurgeModal(false)}
            >
              Huỷ
            </Button>
            <Button
              variant="destructive"
              className="rounded-full"
              onClick={handlePurge}
              disabled={!purgeBefore || purgeLog.isPending}
            >
              <Trash2 aria-hidden="true" />
              {purgeLog.isPending ? 'Đang xoá…' : 'Xoá vĩnh viễn'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FilterField({ id, label, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id} className="text-xs font-semibold text-slate-500">
        {label}
      </Label>
      {children}
    </div>
  )
}

/** Radix Select forbids `value=""`, so "all" maps to a sentinel and back. */
const ALL = '__all'

/**
 * Radix Select forbids `value=""`, so "all" maps to a sentinel and back.
 *
 * `labelFn` dịch giá trị kỹ thuật sang tiếng Việt khi hiển thị; giá trị gửi
 * lên BE vẫn là khoá gốc.
 */
function OptionSelect({ id, value, onChange, options, labelFn }) {
  return (
    <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
      <SelectTrigger id={id}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Tất cả</SelectItem>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {labelFn ? labelFn(o) : o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * Nhóm màu theo "ý nghĩa" hành động, không phải theo tên — để admin scan
 * nhanh thấy dòng nào nguy hiểm mà không cần đọc hết.
 */
const ACTION_TONES = {
  destructive: 'danger',
  create: 'success',
  update: 'warning',
  auth: 'info',
  default: 'outline',
}

const DESTRUCTIVE_RE = /delete|purge|revoke|anonymiz/i
const CREATE_RE = /create|register|import|seed/i
const UPDATE_RE = /update|edit|assign|approve|reject|status/i

/** Chọn tone theo regex trên tên action — hàm thuần, test được. */
function toneForAction(action = '') {
  if (DESTRUCTIVE_RE.test(action)) return 'destructive'
  if (CREATE_RE.test(action)) return 'create'
  if (UPDATE_RE.test(action)) return 'update'
  if (/login|logout|session/i.test(action)) return 'auth'
  return 'default'
}

/** Ký tự đầu của actor để dựng avatar tròn. */
function actorInitial(actorId) {
  return actorId ? actorId.trim().charAt(0).toUpperCase() : '?'
}

/**
 * Popover chi tiết metadata.
 *
 * Trước đây metadata hiện sẵn 1 dòng `k=v` trong card — chiếm chỗ vô nghĩa
 * ở mỗi dòng mà admin phải đọc mới hiểu. Giờ ẩn sau trigger "Chi tiết";
 * mở ra mới thấy bảng key → value (value dài wrap, không cắt cụt), kèm
 * copy-to-clipboard cho giá trị dài và block JSON thô ở cuối.
 */
function MetadataPopover({ metadata = {}, actorId }) {
  const [showRaw, setShowRaw] = useState(false)
  const entries = Object.entries(metadata).filter(([key]) => key !== 'changes')
  const changes =
    metadata.changes ??
    (metadata.from !== undefined && metadata.to !== undefined
      ? { status: { old: metadata.from, new: metadata.to } }
      : {})

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="tinted" size="sm" className="h-7 px-2.5 text-xs">
          <Info className="!size-3" aria-hidden="true" />
          Chi tiết
          <span className="text-brand-700/60">({entries.length})</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-h-[70dvh] w-[min(34rem,calc(100vw-2rem))] overflow-auto p-0"
      >
        <div className="space-y-2 break-words px-3 py-2.5 text-xs">
          <p className="break-all">
            <strong>ID người thực hiện:</strong> {actorId || 'Hệ thống'}
          </p>
          {Object.entries(changes).map(([field, change]) => (
            <p key={field}>
              <strong>
                {{
                  fullName: 'Họ và tên',
                  nickname: 'Biệt danh',
                  status: 'Trạng thái',
                  published: 'Công khai',
                  enabled: 'Bật tính năng',
                  role: 'Vai trò',
                  title: 'Tiêu đề',
                }[field] || field}
                :
              </strong>{' '}
              {formatMetadataValue(
                change && Object.hasOwn(change, 'old') ? change.old : change?.before,
              )}{' '}
              →{' '}
              {formatMetadataValue(
                change && Object.hasOwn(change, 'new') ? change.new : change?.after,
              )}
            </p>
          ))}
          {Object.keys(changes).length === 0 && (
            <p className="text-slate-500">Bản ghi này chưa lưu giá trị trước/sau.</p>
          )}
        </div>
        <dl className="max-h-64 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
          {entries.map(([key, value]) => (
            <div key={key} className="grid grid-cols-[minmax(0,7rem)_1fr] gap-2 px-3 py-1.5">
              <dt className="truncate text-[11px] text-slate-500" title={key}>
                {key}
              </dt>
              <dd
                className="min-w-0 break-words text-[11px] text-slate-800"
                style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
              >
                {formatMetadataValue(value)}
              </dd>
            </div>
          ))}
        </dl>
        <div className="border-t border-slate-900/[0.06] px-3 py-1.5">
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={showRaw}
            onClick={() => setShowRaw((v) => !v)}
            className="h-7 px-1.5 text-[11px] text-slate-500"
          >
            <ChevronRight
              className={cn('!size-3 transition-transform', showRaw && 'rotate-90')}
              aria-hidden="true"
            />
            JSON thô
          </Button>
          {showRaw && (
            <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-900/[0.03] px-2 py-1.5 font-mono text-[11px] leading-relaxed text-slate-600">
              {JSON.stringify(metadata, null, 2)}
            </pre>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** `null` hiện rõ thay vì trống; object/array đẹp 1 dòng; string giữ nguyên. */
function formatMetadataValue(value) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'boolean') return value ? 'Bật (on)' : 'Tắt (off)'
  if (typeof value === 'string') return value
  return JSON.stringify(value)
}

/**
 * Một thẻ audit log.
 *
 * Trước đây là row `border-b` phẳng — nhiều dòng giống hệt nhau, khó quét
 * mắt tìm dòng quan trọng. Giờ mỗi bản ghi là 1 card có:
 *   - badge action tô màu theo nhóm rủi ro
 *   - avatar chữ cái đầu + tên actor
 *   - entity/id dạng chip mono
 *   - thời gian cố định bên phải (tabular-nums để không nhảy cột)
 *   - popover "Chi tiết" cho metadata (mặc định đóng)
 */
function AuditLogCard({ log }) {
  const tone = ACTION_TONES[toneForAction(log.action)]

  return (
    <li className="px-4 py-3.5 sm:px-5">
      <div className="flex items-start gap-3">
        {/* Avatar actor */}
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[12px] font-semibold text-white"
        >
          {actorInitial(log.actorFullName || log.actorName)}
        </div>

        <div className="min-w-0 flex-1">
          {/* Dòng 1 — action + entity + actor */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <Badge
              variant={tone}
              className={isKnownAction(log.action) ? undefined : 'font-mono'}
              title={log.action}
            >
              {actionLabel(log.action)}
            </Badge>

            <span className="flex items-center gap-1 text-[12px] text-slate-500">
              <span title={log.entity}>{entityLabel(log.entity)}</span>
              {log.entityId && (
                <span
                  className="text-slate-400"
                  style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                >
                  #{log.entityId}
                </span>
              )}
            </span>

            <span className="text-[12px] text-slate-400">
              bởi{' '}
              <span className="font-medium text-slate-700">
                {log.actorFullName ||
                  log.actorName ||
                  (log.actorId ? 'Tài khoản đã xóa' : 'Hệ thống')}
                {log.actorFullName && log.actorName ? ` · ${log.actorName}` : ''}
                {log.actorCode ? ` · @${log.actorCode.replace(/^@/, '')}` : ''}
              </span>
            </span>

            <time
              dateTime={log.createdAt ?? undefined}
              className="ml-auto shrink-0 text-[11px] tabular-nums text-slate-400"
            >
              {formatTime(log.createdAt)}
            </time>
          </div>

          {/* Dòng 2 — IP + metadata */}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {log.ipAddress && (
              <Badge variant="outline" className="text-[11px] tabular-nums text-slate-500">
                {log.ipAddress}
              </Badge>
            )}

            <MetadataPopover metadata={log.metadata ?? {}} actorId={log.actorId} />
          </div>
        </div>
      </div>
    </li>
  )
}

/** `HH:MM` hôm nay, ngày kèm nếu khác hôm nay — gọn cho cột thời gian. */
function formatTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}
