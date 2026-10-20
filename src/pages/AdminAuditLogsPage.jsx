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
 *   - EditorialRowList + EditorialRow cho timeline
 *
 * Filter: actorId (text), action (select), entity (select), date range.
 * Actions (gắn góc phải hero): xuất CSV + xoá log cũ → confirm modal.
 */
import { useQueryClient } from '@tanstack/react-query'
import { Download, RefreshCw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
} from '@/components/ui'
import { Input } from '@/components/ui/input'
import {
  useAuditLogs,
  useExportAuditLog,
  usePurgeAuditLog,
} from '@/features/admin/data/useAuditLogs'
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

const PAGE_SIZE = 50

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
  const [page, setPage] = useState(1)

  // Khi đổi filter → reset về trang 1
  const resetPage = () => setPage(1)

  const filters = {
    ...(actorId ? { actorId } : {}),
    ...(action ? { action } : {}),
    ...(entity ? { entity } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
    limit: PAGE_SIZE,
  }

  const { data, isLoading, isFetching, refetch } = useAuditLogs(filters)
  const logs = data?.auditLogs || []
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
          push.success(`Đã xoá ${result?.deletedCount ?? 0} bản ghi.`)
          setShowPurgeModal(false)
          qc.invalidateQueries({ queryKey: ['audit'] })
        },
        onError: (err) => {
          push.error(err?.message ?? 'Xoá thất bại.')
        },
      },
    )
  }

  // Pagination (client-side trên batch đầu tiên)
  const totalPages = Math.max(1, Math.ceil(logs.length / PAGE_SIZE))
  const pagedLogs = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const start = logs.length > 0 ? (page - 1) * PAGE_SIZE + 1 : 0
  const end = Math.min(page * PAGE_SIZE, logs.length)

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

      {/* Filter bar */}
      <EditorialSection eyebrow="Hai." title="Bộ lọc" animationDelay={120}>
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
                onChange={(e) => {
                  setActorId(e.target.value)
                  resetPage()
                }}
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
              onChange={(e) => {
                setAction(e.target.value)
                resetPage()
              }}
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
              onChange={(e) => {
                setEntity(e.target.value)
                resetPage()
              }}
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
              onChange={(e) => {
                setFrom(e.target.value)
                resetPage()
              }}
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
              onChange={(e) => {
                setTo(e.target.value)
                resetPage()
              }}
            />
          </div>
        </div>
      </EditorialSection>

      {/* List */}
      <EditorialSection
        eyebrow="Ba."
        title="Danh sách"
        meta={
          logs.length > 0
            ? `${start.toLocaleString('vi-VN')}–${end.toLocaleString('vi-VN')} / ${total.toLocaleString('vi-VN')}`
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
            <EditorialRowList stagger={240} increment={50}>
              {pagedLogs.map((log) => (
                <EditorialRow key={log.id} size="sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span
                          className="text-[15px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {log.action}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                          {log.entity}
                        </span>
                        {log.entityId && (
                          <span
                            className="text-[11px] text-slate-500"
                            style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                          >
                            #{log.entityId}
                          </span>
                        )}
                      </div>
                      {log.actorId && (
                        <p className="mt-1 text-[12px] text-slate-500">
                          Bởi{' '}
                          <span className="font-medium text-slate-700">{log.actorId}</span>
                          {log.ipAddress && (
                            <span className="ml-2 text-slate-400 tabular-nums">
                              · {log.ipAddress}
                            </span>
                          )}
                        </p>
                      )}
                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <pre
                          className="mt-2 max-w-2xl overflow-x-auto whitespace-pre-wrap rounded border border-slate-100 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600"
                          style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                        >
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      )}
                    </div>
                    <time className="shrink-0 text-[11px] tabular-nums text-slate-400">
                      {log.createdAt
                        ? new Date(log.createdAt).toLocaleString('vi-VN')
                        : '—'}
                    </time>
                  </div>
                </EditorialRow>
              ))}
            </EditorialRowList>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3 text-[13px]">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="border-b border-transparent pb-0.5 font-medium text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-30 disabled:hover:border-transparent disabled:hover:text-slate-500"
                >
                  ← Trang trước
                </button>
                <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400 tabular-nums">
                  Trang {page} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="border-b border-transparent pb-0.5 font-medium text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:opacity-30 disabled:hover:border-transparent disabled:hover:text-slate-500"
                >
                  Trang sau →
                </button>
              </div>
            )}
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