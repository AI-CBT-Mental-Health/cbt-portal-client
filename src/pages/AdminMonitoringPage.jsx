/**
 * @file AdminMonitoringPage — System health dashboard cho admin.
 *
 * Route: /admin/monitoring
 * Auth : admin only
 *
 * Layout: EditorialHero header + 3 stat cards (DB, Redis, Uptime) +
 * info callout về endpoint đang poll. Dùng endpoint public:
 *   - GET /api/v1/health       — always-200 uptime heart-beat
 *   - GET /api/v1/health/ready  — DB + Redis health
 *   - GET /api/v1/health/redis  — Redis-only probe với latency
 */
import { RefreshCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import {
  EditorialHero,
  EditorialSection,
  EditorialStat,
  EditorialCallout,
} from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'

function timeAgo(ms) {
  if (!ms) return '—'
  const s = Math.floor((Date.now() - ms) / 1000)
  if (s < 60) return `${s}s trước`
  if (s < 3600) return `${Math.floor(s / 60)}m trước`
  if (s < 86400) return `${Math.floor(s / 3600)}h trước`
  return `${Math.floor(s / 86400)}d trước`
}

export function AdminMonitoringPage() {
  const [ready, setReady] = useState(null)
  const [redis, setRedis] = useState(null)
  const [uptime, setUptime] = useState(null)
  const [lastPolled, setLastPolled] = useState(null)
  const [isFetching, setIsFetching] = useState(false)
  const [pollError, setPollError] = useState(null)
  const [samples, setSamples] = useState([])

  const poll = async () => {
    setIsFetching(true)
    setPollError(null)
    try {
      const [r, redisData, heart] = await Promise.all([
        apiFetch('health/ready'),
        apiFetch('health/redis').catch(() => null),
        apiFetch('health').catch(() => null),
      ])
      const dbOkNow = r?.database === 'connected'
      const redisDown = redisData?.redis === 'disconnected'
      setReady(r)
      setRedis(redisData)
      setUptime(heart)
      setLastPolled(Date.now())
      setSamples((prev) => {
        const next = [...prev, { t: Date.now(), ok: dbOkNow && !redisDown }]
        return next.slice(-8)
      })
    } catch (err) {
      setPollError(err?.message ?? 'Poll thất bại.')
    } finally {
      setIsFetching(false)
    }
  }

  const pollRef = useRef(poll)
  // Ref mới nhất của poll() — tránh warning "exhaustive-deps" mà không cần tắt rule.
  pollRef.current = poll

  useEffect(() => {
    pollRef.current()
    const interval = setInterval(() => pollRef.current(), 30_000)
    return () => clearInterval(interval)
  }, [])

  const dbOk = ready?.database === 'connected'
  const redisOk = redis?.status === 'ok'
  const overallOk = dbOk && (redis?.redis !== 'disconnected')

  return (
    <>
      <EditorialHero
        title="Monitoring"
        subtitle="Trạng thái sức khoẻ hệ thống — DB, Redis, uptime. Tự động poll mỗi 30 giây."
        action={
          <button
            onClick={poll}
            disabled={isFetching}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
            Poll ngay
          </button>
        }
        className="mb-0"
      />

      {/* Status callout */}
      <EditorialSection>
        {pollError ? (
          <EditorialCallout tone="rose" label="Lỗi" message={`Không kết nối được /health: ${pollError}. Hệ thống có thể đang down hoặc CORS chặn.`} />
        ) : overallOk ? (
          <EditorialCallout tone="emerald" label="Tất cả OK" message="DB connected, Redis responded, heart-beat uptime OK." />
        ) : (
          <EditorialCallout tone="amber" label="Một số thành phần degraded" message="Kiểm tra chi tiết bên dưới. Endpoint /health/ready vẫn public — không cần đăng nhập." />
        )}
      </EditorialSection>

      {/* Stat strip */}
      <EditorialSection>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-12">
          <EditorialStat
            value={ready ? (dbOk ? 'OK' : 'DOWN') : '—'}
            caption="Database (MSSQL)"
            severity={dbOk ? 'mild' : ready ? 'severe' : undefined}
          />
          <EditorialStat
            value={redis ? (redisOk ? 'OK' : redis.redis === 'disabled' ? 'TẮT' : 'DOWN') : '—'}
            caption="Redis cache"
            severity={redis?.redis === 'disconnected' ? 'moderately_severe' : 'mild'}
          />
          <EditorialStat
            value={redis?.latencyMs != null ? `${redis.latencyMs} ms` : '—'}
            caption="Redis latency"
            severity="mild"
          />
        </div>
      </EditorialSection>

      {/* Metadata */}
      <EditorialSection>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-4 text-sm md:grid-cols-2">
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Trạng thái heart-beat
              </div>
              <div className="mt-1 font-mono text-slate-900">
                {uptime?.status ?? '—'} {uptime?.timestamp && (
                  <span className="ml-2 text-xs text-slate-400">
                    · {new Date(uptime.timestamp).toLocaleTimeString('vi-VN')}
                  </span>
                )}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Polled lần cuối
              </div>
              <div className="mt-1 font-mono text-slate-900">
                {lastPolled ? `${timeAgo(lastPolled)} · ${new Date(lastPolled).toLocaleTimeString('vi-VN')}` : '—'}
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="text-xs font-medium uppercase tracking-wider text-slate-500">
                Raw response (last poll)
              </div>
              <pre className="mt-1 overflow-x-auto rounded bg-slate-50 px-3 py-2 text-xs text-slate-700">
                {JSON.stringify({ ready, redis }, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </EditorialSection>

      {/* Recent health samples */}
      <EditorialSection>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
            Health history (lần poll gần nhất)
          </div>
          <div className="flex items-end gap-1">
            {samples.map((s, i) => (
              <div
                key={i}
                title={`${new Date(s.t).toLocaleTimeString('vi-VN')} · ${s.ok ? 'OK' : 'DEGRADED'}`}
                className={`min-h-[24px] min-w-[24px] flex-1 rounded-sm ${s.ok ? 'bg-emerald-400' : 'bg-amber-400'}`}
                style={{ height: 24 }}
              />
            ))}
            {samples.length === 0 && (
              <div className="text-xs text-slate-400">Chưa có sample — đợi 1 chu kỳ poll.</div>
            )}
          </div>
        </div>
      </EditorialSection>

      {/* Info */}
      <EditorialSection>
        <EditorialCallout
          tone="slate"
          label="Về endpoint"
          message="Trang này poll /api/v1/health, /api/v1/health/ready, và /api/v1/health/redis — cả 3 đều public, không cần auth. Có thể cấu hình Datadog / Uptime Kuma trỏ thẳng vào đây."
        />
      </EditorialSection>
    </>
  )
}