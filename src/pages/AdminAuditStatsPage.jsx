/**
 * @file AdminAuditStatsPage — Phân tích audit log cho admin.
 *
 * Route: /admin/audit-stats
 * Auth : admin only
 *
 * Editorial pattern (đồng bộ AdminSessionsPage / AdminUsersPage):
 *   - wrapper `mx-auto max-w-4xl space-y-10`
 *   - EditorialHero eyebrow/title/em/description
 *   - EditorialSection eyebrow + title + meta + animationDelay
 *   - EditorialStat grid 4-up với icon 20px slate-400 phía trên
 *   - Bar chart bằng div thuần (không recharts) — đồng bộ AdminMonitoringPage
 */
import { Activity, ScrollText, TrendingUp, Zap } from 'lucide-react'

import {
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useAuditStats } from '@/features/admin/data/useAuditLogs'

/** Sparkline ngang — bar chart bằng div thuần. */
function SimpleBarChart({ data }) {
  if (!data || data.length === 0) return null
  const max = Math.max(...data.map((d) => d.count))
  const recent = data.slice(-14)
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1">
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
      <div className="flex gap-1">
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

/** Top actors — danh sách với progress bar. */
function TopActorsList({ actors }) {
  if (!actors || actors.length === 0) return null
  const max = actors[0]?.count ?? 1
  return (
    <div className="space-y-3">
      {actors.slice(0, 5).map((a, i) => (
        <div key={a.actorId} className="flex items-center gap-3">
          <span
            className="w-5 text-right text-[11px] uppercase tabular-nums text-slate-400"
            style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <span
                className="truncate text-[14px] font-medium text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {a.actorId}
              </span>
              <span className="ml-2 shrink-0 text-[12px] tabular-nums text-slate-500">
                {a.count}
              </span>
            </div>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100">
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

/** Breakdown chip — pill mỗi nhóm + số đếm. */
function BreakdownChips({ eyebrow, title, items, accent }) {
  if (!items || Object.keys(items).length === 0) return null
  const sorted = Object.entries(items).sort((a, b) => b[1] - a[1])
  return (
    <EditorialSection
      eyebrow={eyebrow}
      title={title}
      divider={false}
      animationDelay={420}
    >
      <div className="flex flex-wrap gap-2">
        {sorted.map(([key, count]) => (
          <span
            key={key}
            className={
              accent === 'brand'
                ? 'inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[12px] font-medium text-brand-700'
                : 'inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-700'
            }
          >
            {key}
            <span
              className={
                accent === 'brand'
                  ? 'rounded-full bg-brand-100 px-1.5 py-0.5 text-[10px] font-semibold text-brand-600 tabular-nums'
                  : 'rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums'
              }
            >
              {count}
            </span>
          </span>
        ))}
      </div>
    </EditorialSection>
  )
}

export function AdminAuditStatsPage() {
  const { data, isLoading } = useAuditStats()

  const s = data ?? {}
  const topAction = s.byAction
    ? Object.entries(s.byAction).sort((a, b) => b[1] - a[1])[0]
    : null

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Audit"
        em="analytics"
        description="Tổng quan hoạt động 30 ngày gần nhất — theo hành động, đối tượng và người thực hiện."
      />

      {/* Stats — editorial 4-up */}
      <EditorialSection eyebrow="Hai." title="Chỉ số tổng quan" divider={false} animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
            <ScrollText className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
            <div className="mt-3">
              <EditorialStat
                value={isLoading ? null : (s.totalLogs ?? 0).toLocaleString('vi-VN')}
                caption="Tổng audit logs"
              />
            </div>
          </div>
          <div className="ed-rise text-center" style={{ animationDelay: '180ms' }}>
            <Activity className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
            <div className="mt-3">
              <EditorialStat
                value={isLoading ? null : (s.last24h ?? 0).toLocaleString('vi-VN')}
                caption="Hoạt động 24 giờ qua"
              />
            </div>
          </div>
          <div className="ed-rise text-center" style={{ animationDelay: '220ms' }}>
            <Zap className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
            <div className="mt-3">
              <EditorialStat
                value={isLoading || !topAction ? null : topAction[0]}
                caption="Hành động phổ biến"
                suffix={topAction ? `${topAction[1]} lần` : undefined}
              />
            </div>
          </div>
          <div className="ed-rise text-center" style={{ animationDelay: '260ms' }}>
            <TrendingUp className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
            <div className="mt-3">
              <EditorialStat
                value={
                  isLoading || !s.byEntity
                    ? null
                    : Object.entries(s.byEntity).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—'
                }
                caption="Đối tượng phổ biến"
              />
            </div>
          </div>
        </div>
      </EditorialSection>

      {/* Charts */}
      <EditorialSection
        eyebrow="Ba."
        title="Hoạt động theo thời gian và người thực hiện"
        divider={false}
        animationDelay={220}
      >
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3
              className="mb-4 text-[13px] font-medium uppercase tracking-[0.16em] text-slate-500"
            >
              Số audit log theo ngày
            </h3>
            <SimpleBarChart data={s.byDay} />
          </div>
          <div>
            <h3
              className="mb-4 text-[13px] font-medium uppercase tracking-[0.16em] text-slate-500"
            >
              Top người thực hiện
            </h3>
            <TopActorsList actors={s.topActors} />
          </div>
        </div>
      </EditorialSection>

      <BreakdownChips eyebrow="Tư." title="Phân bố theo hành động" items={s.byAction} />
      <BreakdownChips
        eyebrow="Năm."
        title="Phân bố theo đối tượng"
        items={s.byEntity}
        accent="brand"
      />
    </div>
  )
}