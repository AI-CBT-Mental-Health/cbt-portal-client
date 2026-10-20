/**
 * @file AdminMonitoringPage — Trạng thái sức khoẻ hệ thống cho admin.
 *
 * Route: /admin/monitoring
 * Auth : admin only
 *
 * Editorial pattern (đồng bộ AdminSessionsPage / AdminAlertsPage):
 *   - wrapper `mx-auto max-w-4xl space-y-10`
 *   - EditorialHero eyebrow/title/em/description
 *   - EditorialSection eyebrow + title, rule-line thay vì Card
 *   - EditorialStat grid 4-up với icon mảnh 20px slate-400 ở trên
 *
 * Nguồn dữ liệu — qua `useSystemHealth()`, tự poll mỗi 30s.
 */
import { Activity, Database, Gauge, RefreshCw, Server } from 'lucide-react'

import {
  EditorialCallout,
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { useSystemHealth } from '@/features/admin/data/useSystemHealth'

/** Trạng thái tổng quát — chỉ 3 nhánh để callout đọc gọn. */
function deriveOverall(ready, redis) {
  if (!ready) return null
  if (ready.database !== 'connected') return 'down'
  if (redis?.redis === 'disconnected') return 'degraded'
  return 'ok'
}

export function AdminMonitoringPage() {
  const { data, isLoading, isFetching, refetch, error, dataUpdatedAt } = useSystemHealth()

  const ready = data?.ready ?? null
  const redis = data?.redis ?? null
  const beat = data?.beat ?? null

  const overall = deriveOverall(ready, redis)
  const dbOk = ready?.database === 'connected'
  const redisDown = redis?.redis === 'disconnected'
  const redisDisabled = redis?.redis === 'disabled'

  const stats = [
    {
      value: ready ? (dbOk ? 'Kết nối' : 'Mất kết nối') : null,
      caption: 'Database MSSQL',
      Icon: Database,
      severity: dbOk ? null : ready ? 'severe' : null,
    },
    {
      value: redis
        ? redisDown
          ? 'Mất kết nối'
          : redisDisabled
            ? 'Đã tắt'
            : 'Kết nối'
        : null,
      caption: 'Redis cache',
      Icon: Server,
      severity: redisDown ? 'moderately_severe' : null,
    },
    {
      value: redis?.latencyMs != null ? `${redis.latencyMs}` : null,
      suffix: redis?.latencyMs != null ? 'ms' : undefined,
      caption: 'Độ trễ Redis',
      Icon: Gauge,
      severity: redis?.latencyMs > 100 ? 'moderate' : null,
    },
    {
      value: beat?.status ?? null,
      caption: 'Heart-beat API',
      Icon: Activity,
      severity: beat?.status && beat.status !== 'ok' ? 'moderate' : null,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Sức khoẻ"
        em="hệ thống"
        description="Tình trạng kết nối database, cache và API. Tự động kiểm tra mỗi 30 giây."
      />

      {/* Status callout */}
      <EditorialSection eyebrow="Hai." title="Trạng thái hiện tại" animationDelay={120}>
        {error ? (
          <EditorialCallout
            tone="rose"
            label="Không đọc được endpoint"
            message={`${error.message}. Có thể API đang dừng hoặc request bị chặn.`}
          />
        ) : overall === 'ok' ? (
          <EditorialCallout
            tone="emerald"
            label="Ổn"
            message="Database, Redis và API đều phản hồi bình thường."
          />
        ) : overall === 'degraded' ? (
          <EditorialCallout
            tone="amber"
            label="Cache không phản hồi"
            message="Database vẫn kết nối, nhưng Redis không trả lời. Trang vẫn dùng được vì database là nguồn dữ liệu chính."
          />
        ) : overall === 'down' ? (
          <EditorialCallout
            tone="rose"
            label="Mất kết nối"
            message="Database không phản hồi. Kiểm tra container MSSQL và kết nối mạng."
          />
        ) : (
          <EditorialCallout
            tone="slate"
            label={isLoading ? 'Đang kiểm tra' : 'Chưa có dữ liệu'}
            message="Đang gọi endpoint sức khoẻ hệ thống."
          />
        )}
      </EditorialSection>

      {/* Stats — editorial 4-up */}
      <EditorialSection eyebrow="Ba." title="Chỉ số" animationDelay={220}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((k) => {
            const Icon = k.Icon
            return (
              <div key={k.caption} className="ed-rise text-center" style={{ animationDelay: '240ms' }}>
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
                <div className="mt-3">
                  <EditorialStat
                    value={isLoading ? null : k.value}
                    caption={k.caption}
                    suffix={k.suffix}
                    severity={k.severity}
                  />
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] uppercase tracking-[0.16em] text-slate-400">
          <span className="tabular-nums">
            Cập nhật lúc{' '}
            {dataUpdatedAt
              ? new Date(dataUpdatedAt).toLocaleTimeString('vi-VN', {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                })
              : '—'}
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 transition hover:text-slate-600 disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${isFetching ? 'animate-spin' : ''}`} aria-hidden="true" />
            {isFetching ? 'Đang kiểm tra' : 'Kiểm tra lại'}
          </button>
        </div>
      </EditorialSection>

      {/* Endpoint map */}
      <EditorialSection
        eyebrow="Bốn."
        title="Endpoint theo dõi"
        description="Cả ba mở ở mức public — có thể trỏ Datadog hoặc Uptime Kuma vào thẳng."
        animationDelay={320}
      >
        <div className="space-y-3">
          {[
            { path: '/api/v1/health', purpose: 'Heart-beat' },
            { path: '/api/v1/health/ready', purpose: 'Database + Redis' },
            { path: '/api/v1/health/redis', purpose: 'Redis + độ trễ' },
          ].map((e) => (
            <div
              key={e.path}
              className="flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3 last:border-b-0"
            >
              <code
                className="text-[13px] text-slate-700"
                style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
              >
                {e.path}
              </code>
              <span className="shrink-0 text-[11px] uppercase tracking-[0.16em] text-slate-400">
                {e.purpose}
              </span>
            </div>
          ))}
        </div>
      </EditorialSection>
    </div>
  )
}