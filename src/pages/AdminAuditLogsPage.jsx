/**
 * @file AdminAuditLogsPage — Centralized audit log viewer for admin.
 *
 * Route: /admin/audit-logs
 * Auth : admin only
 *
 * Layout: EditorialHero header + filter bar + EditorialRowList timeline.
 * Filter: actorId, action, entity, date range (from/to).
 * Actions: Xuất CSV (download) + Xoá log cũ (confirm modal → purge).
 */
import { useQueryClient } from '@tanstack/react-query'
import { Search, Download, Trash2, RefreshCw } from 'lucide-react'
import { useState } from 'react'

import {
  EditorialHero,
  EditorialSection,
  EditorialRowList,
  EditorialRow,
  EditorialEmpty,
} from '@/components/ui'
import { useAuditLogs, useExportAuditLog, usePurgeAuditLog } from '@/features/admin/data/useAuditLogs'
import { useToastStore } from '@/app/providers/toastStore'
import { cn } from '@/lib/utils'

/** Các action phổ biến để filter nhanh */
const COMMON_ACTIONS = [
  'login', 'logout', 'update_user', 'create_user', 'delete_user',
  'purge_audit_logs', 'create_handout', 'update_handout', 'delete_handout',
  'create_question', 'update_question', 'delete_question',
]

const COMMON_ENTITIES = ['user', 'handout', 'question', 'curriculum', 'article']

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
  const PAGE_SIZE = 50

  // Build filter object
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
        onSuccess: (data) => {
          push.success(`Đã xoá ${data?.deletedCount ?? 0} bản ghi.`)
          setShowPurgeModal(false)
          refetch()
        },
        onError: (err) => {
          push.error(err?.message ?? 'Xoá thất bại.')
        },
      },
    )
  }

  // Pagination
  const totalPages = Math.ceil(total / PAGE_SIZE)
  const pagedLogs = logs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <>
      {/* Header */}
      <EditorialHero
        title="Audit Logs"
        subtitle="Lịch sử hoạt động toàn hệ thống — ai làm gì, khi nào, từ đâu."
        className="mb-0"
      />

      {/* Filter bar */}
      <EditorialSection className="border-b border-slate-200">
        <div className="flex flex-wrap items-end gap-3">
          {/* actorId */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Người thực hiện</span>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={actorId}
                onChange={(e) => { setActorId(e.target.value); setPage(1) }}
                placeholder="demo-admin"
                className="w-40 rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </label>

          {/* action */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Hành động</span>
            <select
              value={action}
              onChange={(e) => { setAction(e.target.value); setPage(1) }}
              className="rounded-md border border-slate-300 py-2 pl-3 pr-8 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">Tất cả</option>
              {COMMON_ACTIONS.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </label>

          {/* entity */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Đối tượng</span>
            <select
              value={entity}
              onChange={(e) => { setEntity(e.target.value); setPage(1) }}
              className="rounded-md border border-slate-300 py-2 pl-3 pr-8 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">Tất cả</option>
              {COMMON_ENTITIES.map((e) => (
                <option key={e} value={e}>{e}</option>
              ))}
            </select>
          </label>

          {/* date range */}
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Từ ngày</span>
            <input
              type="date"
              value={from}
              onChange={(e) => { setFrom(e.target.value); setPage(1) }}
              className="rounded-md border border-slate-300 py-2 pl-3 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-500">Đến ngày</span>
            <input
              type="date"
              value={to}
              onChange={(e) => { setTo(e.target.value); setPage(1) }}
              className="rounded-md border border-slate-300 py-2 pl-3 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </label>

          {/* actions */}
          <div className="ml-auto flex items-center gap-2">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              title="Làm mới"
              className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-300 text-slate-500 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={cn('h-4 w-4', isFetching && 'animate-spin')} />
            </button>
            <button
              onClick={() => exportLog.mutate()}
              disabled={isLoading}
              className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Xuất CSV
            </button>
            <button
              onClick={() => setShowPurgeModal(true)}
              className="flex items-center gap-2 rounded-md border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" />
              Xoá log cũ
            </button>
          </div>
        </div>

        {/* Count summary */}
        {total > 0 && (
          <p className="mt-3 text-xs text-slate-400">
            Hiển thị {pagedLogs.length} / {total} bản ghi
            {page > 1 && ` (trang ${page}/${totalPages})`}
          </p>
        )}
      </EditorialSection>

      {/* Log list */}
      <EditorialSection>
        {isLoading ? (
          <EditorialEmpty message="Đang tải audit logs..." />
        ) : pagedLogs.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Không có bản ghi nào khớp với bộ lọc hiện tại."
          />
        ) : (
          <>
            <EditorialRowList stagger={60} increment={20}>
              {pagedLogs.map((log) => (
                <EditorialRow key={log.id} size="sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {log.action}
                        </span>
                        <span className="text-[11px] uppercase tracking-wider text-slate-400">
                          {log.entity}
                        </span>
                        {log.entityId && (
                          <span className="font-mono text-[11px] text-slate-500">
                            #{log.entityId}
                          </span>
                        )}
                      </div>
                      {log.actorId && (
                        <p className="mt-0.5 text-xs text-slate-500">
                          bởi <span className="font-medium text-slate-700">{log.actorId}</span>
                          {log.ipAddress && (
                            <span className="ml-2 text-slate-400">· {log.ipAddress}</span>
                          )}
                        </p>
                      )}
                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <pre className="mt-1 max-w-2xl overflow-x-auto whitespace-pre-wrap rounded bg-slate-50 px-2 py-1.5 text-[11px] text-slate-600">
                          {JSON.stringify(log.metadata, null, 2)}
                        </pre>
                      )}
                    </div>
                    <time className="shrink-0 text-[11px] tabular-nums text-slate-400">
                      {log.createdAt ? new Date(log.createdAt).toLocaleString('vi-VN') : '—'}
                    </time>
                  </div>
                </EditorialRow>
              ))}
            </EditorialRowList>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  ←
                </button>
                <span className="text-sm text-slate-500">
                  Trang {page} / {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  →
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
            <h3 className="mb-2 text-lg font-semibold text-slate-900">Xoá audit log cũ</h3>
            <p className="mb-4 text-sm text-slate-600">
              Hệ thống sẽ xoá toàn bộ bản ghi audit log cũ hơn ngày bạn chọn. Thao tác này{' '}
              <strong>không thể hoàn tác</strong>.
            </p>
            <label className="mb-4 flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-500">Xoá log cũ hơn ngày</span>
              <input
                type="date"
                value={purgeBefore}
                onChange={(e) => setPurgeBefore(e.target.value)}
                className="rounded-md border border-slate-300 py-2 pl-3 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowPurgeModal(false)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Huỷ
              </button>
              <button
                onClick={handlePurge}
                disabled={!purgeBefore || purgeLog.isPending}
                className="flex items-center gap-2 rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {purgeLog.isPending ? 'Đang xoá...' : 'Xoá vĩnh viễn'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
