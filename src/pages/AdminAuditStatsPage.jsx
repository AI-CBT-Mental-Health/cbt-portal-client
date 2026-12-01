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
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { EditorialHero, EditorialSection, EditorialStat } from '@/components/ui'
import { useAuditStats } from '@/features/admin/data/useAuditLogs'
import { zeroFillDays } from '@/features/admin/domain/auditDays'
import { actionLabel, entityLabel, isKnownAction } from '@/features/admin/domain/auditLabels'

/** Số ngày hiển thị trên trục ngang — khớp cửa sổ 30 ngày của BE. */
const CHART_DAYS = 30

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
  return (
    <div className="space-y-2">
      <div className="h-72 min-w-0" aria-label="Biểu đồ số nhật ký theo ngày">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={rows}
            margin={{ top: 24, right: 12, bottom: 8, left: 0 }}
            accessibilityLayer
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="date"
              tickFormatter={(date) => date.slice(5)}
              interval={4}
              tick={{ fontSize: 11 }}
            />
            <YAxis allowDecimals={false} width={45} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => [value, 'Số nhật ký']} />
            <Bar
              dataKey="count"
              fill="var(--color-brand-600, #0f766e)"
              radius={[4, 4, 0, 0]}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="count"
                position="top"
                formatter={(value) => (value > 0 ? value : '')}
                fontSize={10}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="text-xs text-slate-600">
        <summary>Xem số liệu từng ngày</summary>
        <div className="max-h-48 overflow-auto">
          {rows.map((row) => (
            <p key={row.date} data-testid="audit-day-bar">
              {row.date}: {row.count.toLocaleString('vi-VN')} nhật ký
            </p>
          ))}
        </div>
      </details>
      <p className="text-[11px] text-slate-400">{CHART_DAYS} ngày gần nhất</p>
    </div>
  )
}

/** Top actors — danh sách với progress bar. */
function TopActorsList({ actors }) {
  if (!actors || actors.length === 0) return null
  return (
    <div className="space-y-3">
      <div className="h-72 min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={actors.slice(0, 5).map((actor) => ({
              ...actor,
              name: actor.actorFullName || actor.actorName || actor.actorCode || actor.actorId,
            }))}
            layout="vertical"
            margin={{ right: 40 }}
            accessibilityLayer
          >
            <XAxis type="number" allowDecimals={false} />
            <YAxis dataKey="name" type="category" width={130} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => [value, 'Số nhật ký']} />
            <Bar dataKey="count" fill="var(--color-brand-600, #0f766e)" isAnimationActive={false}>
              <LabelList dataKey="count" position="right" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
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
                {a.actorFullName || a.actorName || a.actorCode || a.actorId}
              </span>
              <span className="ml-2 shrink-0 text-[12px] tabular-nums text-slate-500">
                {a.count}
              </span>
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
      <div
        style={{ height: Math.max(220, sorted.length * 38 + 50) }}
        className="min-w-0"
        aria-label={title}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted.map(([key, count]) => ({ name: labelFn ? labelFn(key) : key, count }))}
            layout="vertical"
            margin={{ top: 8, right: 55, bottom: 8, left: 0 }}
            accessibilityLayer
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={180} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(value) => [value, 'Số nhật ký']} />
            <Bar
              dataKey="count"
              fill="var(--color-brand-600, #0f766e)"
              radius={[0, 4, 4, 0]}
              isAnimationActive={false}
            >
              <LabelList dataKey="count" position="right" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-3 text-xs text-slate-600">
        <summary>Xem bảng số liệu</summary>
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
      </details>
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
        description="Tổng quan toàn bộ nhật ký theo hành động, đối tượng và người thực hiện. Biểu đồ theo ngày hiển thị 30 ngày gần nhất (giờ Việt Nam)."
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
