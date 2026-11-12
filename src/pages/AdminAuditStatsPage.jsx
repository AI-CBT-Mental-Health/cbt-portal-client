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

import { EditorialHero, EditorialSection, EditorialStat } from '@/components/ui'
import { useAuditStats } from '@/features/admin/data/useAuditLogs'
import { zeroFillDays } from '@/features/admin/domain/auditDays'
import { actionLabel, entityLabel, isKnownAction } from '@/features/admin/domain/auditLabels'

/** Số ngày hiển thị trên trục ngang — khớp cửa sổ 30 ngày của BE. */
const CHART_DAYS = 30

/**
 * Bước nhảy nhãn trục X: 30 cột trong cột hẹp sẽ chồng chữ nếu hiện mọi
 * nhãn. Hiện mỗi 5 ngày + luôn hiện ngày cuối.
 */
const LABEL_STEP = 5

/**
 * Bar chart bằng div thuần — đồng bộ `AdminMonitoringPage`.
 *
 * `data` là danh sách ngày CÓ audit log (BE chỉ group theo ngày có dữ liệu).
 * Ta zero-fill thành chuỗi ngày liên tục để biểu đồ luôn có đủ cột, cột rỗng
 * = ngày không có hoạt động (không phải ngày bị thiếu dữ liệu).
 */
function SimpleBarChart({ data, from }) {
  const rows = zeroFillDays(data, from, CHART_DAYS)
  if (rows.length === 0) return null
  const max = Math.max(...rows.map((d) => d.count))
  return (
    <div className="space-y-2">
      <div className="flex items-end gap-px">
        {rows.map((d) => {
          const pct = max > 0 ? (d.count / max) * 100 : 0
          const hasData = d.count > 0
          return (
            <div
              key={d.date}
              data-testid="audit-day-bar"
              title={`${d.date}: ${d.count} lần`}
              className={
                hasData
                  ? 'min-w-[6px] flex-1 rounded-sm bg-brand-400 transition-all hover:bg-brand-600'
                  : 'min-w-[6px] flex-1 rounded-sm bg-slate-100'
              }
              style={{ height: hasData ? `${Math.max(pct, 4)}%` : '2px' }}
            />
          )
        })}
      </div>
      <div className="flex gap-px">
        {rows.map((d, i) => {
          const showLabel = i % LABEL_STEP === 0 || i === rows.length - 1
          if (!showLabel) return <span key={d.date} className="min-w-[6px] flex-1" />
          return (
            <span
              key={d.date}
              className="min-w-[6px] flex-1 text-center text-[11px] tabular-nums text-slate-400"
            >
              {d.date.slice(5)}
            </span>
          )
        })}
      </div>
      <p className="text-[11px] text-slate-400">{CHART_DAYS} ngày gần nhất</p>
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
            className="w-5 text-right text-[11px] tabular-nums text-slate-400"
            style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
          >
            {i + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <span
                className="truncate text-[14px] font-medium text-slate-900"
                title={`Định danh người dùng: ${a.actorId}`}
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

/**
 * Breakdown chip — pill mỗi nhóm + số đếm.
 *
 * `labelFn` dịch khoá kỹ thuật (vd `crypto_setup`) sang tiếng Việt cho người
 * vận hành. Khoá gốc giữ trong `title` để còn tra cứu được.
 */
function BreakdownChips({ eyebrow, title, items, accent, labelFn }) {
  if (!items || Object.keys(items).length === 0) return null
  const sorted = Object.entries(items).sort((a, b) => b[1] - a[1])
  return (
    <EditorialSection eyebrow={eyebrow} title={title} divider={false} animationDelay={420}>
      <div className="flex flex-wrap gap-2">
        {sorted.map(([key, count]) => (
          <span
            key={key}
            title={key}
            className={
              accent === 'brand'
                ? 'inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-[12px] font-medium text-brand-700'
                : 'inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[12px] font-medium text-slate-700'
            }
          >
            {labelFn ? labelFn(key) : key}
            <span
              className={
                accent === 'brand'
                  ? 'rounded-full bg-brand-100 px-1.5 py-0.5 text-[11px] font-semibold text-brand-600 tabular-nums'
                  : 'rounded-full bg-slate-200 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums'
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
  const topAction = s.byAction ? Object.entries(s.byAction).sort((a, b) => b[1] - a[1])[0] : null
  const topEntity = s.byEntity ? Object.entries(s.byEntity).sort((a, b) => b[1] - a[1])[0] : null

  /**
   * Nhãn dài không nhét vào `value` của `EditorialStat` — value đó render ở
   * 36px `tabular-nums` nên chữ sẽ vỡ layout 4-up. Tên hành động/đối tượng
   * đặt ở `hint` (12px), số lần mới là con số chính.
   *
   * Action chưa có nhãn → hiện kèm khoá gốc để người vận hành vẫn tra cứu được.
   */
  const topActionHint = topAction
    ? isKnownAction(topAction[0])
      ? actionLabel(topAction[0])
      : `${actionLabel(topAction[0])} (${topAction[0]})`
    : undefined
  const topEntityHint = topEntity ? entityLabel(topEntity[0]) : undefined

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        title="Audit"
        em="analytics"
        description="Tổng quan hoạt động 30 ngày gần nhất — theo hành động, đối tượng và người thực hiện."
      />

      {/* Stats — editorial 4-up */}
      <EditorialSection title="Chỉ số tổng quan" divider={false} animationDelay={120}>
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
                value={isLoading || !topAction ? null : topAction[1].toLocaleString('vi-VN')}
                caption="Hành động phổ biến"
                suffix={topAction ? 'lần' : undefined}
                hint={topActionHint}
              />
            </div>
          </div>
          <div className="ed-rise text-center" style={{ animationDelay: '260ms' }}>
            <TrendingUp className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
            <div className="mt-3">
              <EditorialStat
                value={isLoading || !topEntity ? null : topEntity[1].toLocaleString('vi-VN')}
                caption="Đối tượng phổ biến"
                suffix={topEntity ? 'lần' : undefined}
                hint={topEntityHint}
              />
            </div>
          </div>
        </div>
      </EditorialSection>

      {/* Charts */}
      <EditorialSection
        title="Hoạt động theo thời gian và người thực hiện"
        divider={false}
        animationDelay={220}
      >
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h3 className="mb-4 text-[13px] font-medium text-slate-500">Số audit log theo ngày</h3>
            <SimpleBarChart data={s.byDay} from={s.from} />
          </div>
          <div>
            <h3 className="mb-4 text-[13px] font-medium text-slate-500">Top người thực hiện</h3>
            <TopActorsList actors={s.topActors} />
          </div>
        </div>
      </EditorialSection>

      <BreakdownChips
        eyebrow="Tư."
        title="Phân bố theo hành động"
        items={s.byAction}
        labelFn={actionLabel}
      />
      <BreakdownChips
        title="Phân bố theo đối tượng"
        items={s.byEntity}
        accent="brand"
        labelFn={entityLabel}
      />
    </div>
  )
}
