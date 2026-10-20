/**
 * @file AdminAuditStatsPage — Audit analytics dashboard.
 *
 * Route: /admin/audit-stats
 * Auth : admin only
 *
 * Layout: EditorialHero header + 4 stat cards + bar chart (last 30 days).
 * Dùng EditorialStat (đã có) cho cards.
 */
import { RefreshCw } from 'lucide-react'

import {
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useAuditStats } from '@/features/admin/data/useAuditLogs'

/** Bar chart đơn giản bằng pure CSS + div (không cần recharts). */
function SimpleBarChart({ data }) {
  if (!data || data.length === 0) return null
  const max = Math.max(...data.map((d) => d.count))
  const recent = data.slice(-14) // chỉ hiện 14 ngày gần nhất
  return (
    <div className="space-y-1">
      <div className="flex items-end gap-[2px]">
        {recent.map((d) => {
          const pct = max > 0 ? (d.count / max) * 100 : 0
          return (
            <div
              key={d.date}
              title={`${d.date}: ${d.count}`}
              className="min-w-[16px] flex-1 rounded-sm bg-brand-400 transition-all hover:bg-brand-600"
              style={{ height: `${Math.max(pct, 2)}%` }}
            />
          )
        })}
      </div>
      <div className="flex gap-[2px]">
        {recent.map((d) => (
          <span
            key={d.date}
            className="min-w-[16px] flex-1 text-center text-[10px] text-slate-400"
          >
            {d.date.slice(5)}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Top actors list. */
function TopActorsList({ actors }) {
  if (!actors || actors.length === 0) return null
  const max = actors[0]?.count ?? 1
  return (
    <div className="space-y-2">
      {actors.slice(0, 5).map((a, i) => (
        <div key={a.actorId} className="flex items-center gap-3">
          <span className="w-5 text-right text-xs font-semibold text-slate-400">{i + 1}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between">
              <span className="truncate text-sm font-medium text-slate-700">{a.actorId}</span>
              <span className="shrink-0 text-xs text-slate-500">{a.count}</span>
            </div>
            <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-brand-400 transition-all"
                style={{ width: `${(a.count / max) * 100}%` }}
              />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export function AdminAuditStatsPage() {
  const { data, isLoading, refetch, isFetching } = useAuditStats()

  if (isLoading) {
    return (
      <>
        <EditorialHero title="Audit Analytics" subtitle="Đang tải..." className="mb-0" />
        <EditorialSection>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-slate-100" />
            ))}
          </div>
        </EditorialSection>
      </>
    )
  }

  const s = data ?? {}
  const topAction = s.byAction ? Object.entries(s.byAction).sort((a, b) => b[1] - a[1])[0] : null

  return (
    <>
      <EditorialHero
        title="Audit Analytics"
        subtitle="Thống kê hoạt động hệ thống — 30 ngày gần nhất."
        action={
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        }
        className="mb-0"
      />

      {/* Stat cards */}
      <EditorialSection>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <EditorialStat
            label="Tổng audit logs"
            value={s.totalLogs?.toLocaleString('vi-VN') ?? '—'}
            icon={
              <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            }
          />
          <EditorialStat
            label="Log 24h qua"
            value={s.last24h?.toLocaleString('vi-VN') ?? '—'}
            icon={
              <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          <EditorialStat
            label="Hành động phổ biến"
            value={topAction ? topAction[0] : '—'}
            subValue={topAction ? `${topAction[1]} lần` : ''}
            icon={
              <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
          <EditorialStat
            label="Đối tượng phổ biến"
            value={
              s.byEntity
                ? Object.entries(s.byEntity).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'
                : '—'
            }
            icon={
              <svg className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
          />
        </div>
      </EditorialSection>

      {/* Charts */}
      <EditorialSection>
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Bar chart — logs by day */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Số audit log theo ngày (14 ngày gần nhất)
            </h3>
            <SimpleBarChart data={s.byDay} />
          </div>

          {/* Top actors */}
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Top người thực hiện
            </h3>
            <TopActorsList actors={s.topActors} />
          </div>
        </div>
      </EditorialSection>

      {/* Action breakdown */}
      {s.byAction && Object.keys(s.byAction).length > 0 && (
        <EditorialSection>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Phân bố theo hành động
            </h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(s.byAction)
                .sort((a, b) => b[1] - a[1])
                .map(([action, count]) => (
                  <span
                    key={action}
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    {action}
                    <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                      {count}
                    </span>
                  </span>
                ))}
            </div>
          </div>
        </EditorialSection>
      )}

      {/* Entity breakdown */}
      {s.byEntity && Object.keys(s.byEntity).length > 0 && (
        <EditorialSection>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Phân bố theo đối tượng
            </h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(s.byEntity)
                .sort((a, b) => b[1] - a[1])
                .map(([entity, count]) => (
                  <span
                    key={entity}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700"
                  >
                    {entity}
                    <span className="rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-600">
                      {count}
                    </span>
                  </span>
                ))}
            </div>
          </div>
        </EditorialSection>
      )}
    </>
  )
}
