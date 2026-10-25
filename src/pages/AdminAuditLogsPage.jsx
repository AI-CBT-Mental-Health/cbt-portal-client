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
 * Danh sách cuộn trong khung phân trang (`ScrollView` + scroll snap) thay vì
 * phân trang dữ liệu: API `GET /audit` chỉ có `limit` không có offset, nên phân
 * trang phía client chỉ cắt nhỏ 1 batch. Metadata rút gọn 1 dòng, bấm mới xem
 * JSON đầy đủ.
 */
import { useQueryClient } from '@tanstack/react-query'
import { Download, Info, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  EditorialEmpty,
  EditorialHero,
  EditorialSection,
} from '@/components/ui'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { useAuditLogs, useExportAuditLog, usePurgeAuditLog } from '@/features/admin/data/useAuditLogs'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'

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

/**
 * Số bản ghi tải 1 lần rồi cuộn trong khung.
 *
 * Vì sao không phân trang: API `GET /audit` chỉ có `limit` không có offset,
 * nên phân trang phía client chỉ cắt nhỏ 1 batch duy nhất. Cuộn trong khung
 * giữ được toàn bộ batch đã tải mà không kéo dài trang.
 */
const FETCH_LIMIT = 200

/** Class Tailwind cho select/date input — khớp với `Input` component. */
const controlCls =
  'h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500'

export function AdminAuditLogsPage() {
  const qc = useQueryClient()
  const push = useToastStore((s) => s.push)

  // Filter state
  const [actorId, setActorId] = useState('')
  const [action, setAction] = useState('')
  const [entity, setEntity] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const filters = {
    ...(actorId ? { actorId } : {}),
    ...(action ? { action } : {}),
    ...(entity ? { entity } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    limit: FETCH_LIMIT,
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
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Audit"
        em="logs"
        description="Ai làm gì, khi nào, từ đâu — toàn bộ hoạt động ghi vào hệ thống."
      />

      {/* CTA — gom "Làm mới / Xuất CSV / Xoá log cũ" vào một hàng dưới hero */}
      <div
        className="ed-rise flex flex-wrap items-center justify-end gap-2"
        style={{ animationDelay: '80ms' }}
      >
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[13px] font-medium text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
          {isFetching ? 'Đang tải' : 'Làm mới'}
        </button>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <button
          type="button"
          onClick={() => exportLog.mutate()}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[13px] font-medium text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" /> Xuất CSV
        </button>
        <span aria-hidden="true" className="text-slate-300">
          ·
        </span>
        <button
          type="button"
          onClick={() => setShowPurgeModal(true)}
          className="inline-flex items-center gap-1.5 border-b border-transparent pb-0.5 text-[13px] font-medium text-slate-500 transition hover:border-rose-300 hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" /> Xoá log cũ
        </button>
      </div>

      {/* Filter bar — không kẻ ngang đáy: filter là thẻ hình thang ngữ cảnh,
          kẻ dưới nó chỉ tạo vạch thừa giữa 2 section. */}
      <EditorialSection eyebrow="Hai." title="Bộ lọc" divider={false} animationDelay={120}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div className="flex flex-col gap-1">
            <span
              htmlFor="audit-filter-actor"
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
            >
              Người thực hiện
            </span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                id="audit-filter-actor"
                type="text"
                value={actorId}
                onChange={(e) => setActorId(e.target.value)}
                placeholder="demo-admin"
                className="pl-9"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="audit-filter-action"
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
            >
              Hành động
            </label>
            <select
              id="audit-filter-action"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              className={controlCls}
            >
              <option value="">Tất cả</option>
              {COMMON_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="audit-filter-entity"
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
            >
              Đối tượng
            </label>
            <select
              id="audit-filter-entity"
              value={entity}
              onChange={(e) => setEntity(e.target.value)}
              className={controlCls}
            >
              <option value="">Tất cả</option>
              {COMMON_ENTITIES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="audit-filter-from"
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
            >
              Từ ngày
            </label>
            <Input
              id="audit-filter-from"
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor="audit-filter-to"
              className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
            >
              Đến ngày
            </label>
            <Input
              id="audit-filter-to"
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
        </div>
      </EditorialSection>

      {/* List — cuộn trong khung cố định, không kéo dài trang */}
      <EditorialSection
        eyebrow="Ba."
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
            {logs.length < total && (
              <p className="mb-3 text-[12px] text-slate-500">
                Đang hiện {logs.length.toLocaleString('vi-VN')} bản ghi mới nhất
                {total > FETCH_LIMIT
                  ? ` — còn ${(total - FETCH_LIMIT).toLocaleString('vi-VN')} bản ghi cũ hơn. Dùng bộ lọc để thu hẹp, hoặc xuất CSV để lấy toàn bộ.`
                  : '.'}
              </p>
            )}
            <ScrollView
              label="Danh sách audit log"
              height="min(70vh, 640px)"
              items={logs}
              renderPage={(pageLogs) => (
                <ul className="flex flex-col gap-2">
                  {pageLogs.map((log) => (
                    <AuditLogCard key={log.id} log={log} />
                  ))}
                </ul>
              )}
            />
          </>
        )}
      </EditorialSection>

      {/* Purge Confirm Modal */}
      {showPurgeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3
              className="mb-3 text-[20px] font-medium text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Xoá log cũ
            </h3>
            <p className="mb-4 text-[14px] leading-relaxed text-slate-600">
              Toàn bộ bản ghi audit log cũ hơn ngày chọn sẽ bị xoá. Thao tác này
              <strong className="text-slate-900"> không thể hoàn tác</strong>.
            </p>
            <div className="mb-5 flex flex-col gap-1">
              <label
                htmlFor="audit-purge-before"
                className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500"
              >
                Xoá log cũ hơn ngày
              </label>
              <Input
                id="audit-purge-before"
                type="date"
                value={purgeBefore}
                onChange={(e) => setPurgeBefore(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowPurgeModal(false)}
                className="text-[14px] font-medium text-slate-500 transition hover:text-slate-900"
              >
                Huỷ
              </button>
              <button
                type="button"
                onClick={handlePurge}
                disabled={!purgeBefore || purgeLog.isPending}
                className="inline-flex items-center gap-2 rounded-md border border-rose-300 bg-white px-4 py-2 text-[13px] font-medium text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {purgeLog.isPending ? 'Đang xoá…' : 'Xoá vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

/**
 * Nhóm màu theo "ý nghĩa" hành động, không phải theo tên — để admin scan
 * nhanh thấy dòng nào nguy hiểm mà không cần đọc hết.
 */
const ACTION_TONES = {
  destructive: 'border-rose-200 bg-rose-50 text-rose-700',
  create: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  update: 'border-amber-200 bg-amber-50 text-amber-700',
  auth: 'border-slate-200 bg-slate-100 text-slate-600',
  default: 'border-slate-200 bg-slate-50 text-slate-600',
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
function MetadataPopover({ metadata }) {
  const entries = Object.entries(metadata)
  if (entries.length === 0) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <Info className="h-3 w-3" aria-hidden="true" />
          Chi tiết
          <span className="text-slate-400">({entries.length})</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 p-0">
        <div className="px-3 pt-2.5 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
          Metadata
        </div>
        <dl className="max-h-64 divide-y divide-slate-100 overflow-y-auto overscroll-contain">
          {entries.map(([key, value]) => (
            <div key={key} className="grid grid-cols-[minmax(0,7rem)_1fr] gap-2 px-3 py-1.5">
              <dt
                className="truncate text-[11px] text-slate-500"
                title={key}
              >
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
        <details className="border-t border-slate-100 px-3 py-1.5">
          <summary className="cursor-pointer text-[11px] font-medium text-slate-500 hover:text-slate-800">
            JSON thô
          </summary>
          <pre
            className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap rounded bg-slate-50 px-2 py-1.5 text-[10px] leading-relaxed text-slate-600"
            style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
          >
            {JSON.stringify(metadata, null, 2)}
          </pre>
        </details>
      </PopoverContent>
    </Popover>
  )
}

/** `null` hiện rõ thay vì trống; object/array đẹp 1 dòng; string giữ nguyên. */
function formatMetadataValue(value) {
  if (value === null || value === undefined) return '—'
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
    <li className="group rounded-lg border border-slate-200 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition hover:border-slate-300 hover:shadow-[0_2px_8px_rgba(15,23,42,0.07)]">
      <div className="flex items-start gap-3">
        {/* Avatar actor */}
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-[12px] font-semibold text-white"
        >
          {actorInitial(log.actorId)}
        </div>

        <div className="min-w-0 flex-1">
          {/* Dòng 1 — action + entity + actor */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <span
              className={cn(
                'rounded-md border px-2 py-0.5 text-[12px] font-medium',
                tone,
              )}
              style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
            >
              {log.action}
            </span>

            <span className="flex items-center gap-1 text-[12px] text-slate-500">
              <span className="uppercase tracking-[0.14em]">{log.entity}</span>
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
              <span className="font-medium text-slate-700">{log.actorId || 'hệ thống'}</span>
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
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] tabular-nums text-slate-500">
                {log.ipAddress}
              </span>
            )}

            {log.metadata && Object.keys(log.metadata).length > 0 && (
              <MetadataPopover metadata={log.metadata} />
            )}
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