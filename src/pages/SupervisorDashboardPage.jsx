import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronRight,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { severityLabel } from '@/core/format'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'
import { cn } from '@/lib/utils'

/** Heaviest first so the supervisor reads in priority order. */
const SEVERITY_ORDER = ['severe', 'moderately-severe', 'moderate', 'mild', 'minimal']

const SEVERITY_BAR = {
  severe: 'bg-red-600',
  'moderately-severe': 'bg-orange-500',
  moderate: 'bg-amber-500',
  mild: 'bg-yellow-400',
  minimal: 'bg-emerald-500',
}

const STATUS_LABEL = {
  scheduled: 'Đã lên lịch',
  in_progress: 'Đang diễn ra',
  completed: 'Hoàn thành',
  cancelled: 'Đã huỷ',
  'no-show': 'Không đến',
}

const SHORTCUTS = [
  {
    to: '/supervisor/threads',
    icon: AlertTriangle,
    title: 'Cảnh báo khủng hoảng',
    description: 'Phân loại cảnh báo do hệ thống và tham vấn viên tạo',
  },
  {
    to: '/supervisor/reports',
    icon: BarChart3,
    title: 'Báo cáo lâm sàng',
    description: 'Xu hướng PHQ-9, tỉ lệ hoàn thành chương trình',
  },
]

/**
 * @file SupervisorDashboardPage — tổng quan an toàn lâm sàng.
 *
 * Nhân vật chính: cảnh báo khủng hoảng đang chờ. Ô cảnh báo chiếm 2/3 hàng
 * đầu (chuyển đỏ khi có ca mức cao) kèm nút mở triage; bên cạnh là ô "mức
 * cao". Phân bố PHQ-9 toàn hệ thống là phần phụ; quy mô hệ thống chỉ là
 * hàng số nhỏ phía dưới.
 *
 * Số liệu: `GET /dashboard/supervisor`.
 */
export function SupervisorDashboardPage() {
  const { data, isLoading, isError } = useSupervisorDashboard()

  const totals = data?.totals || { clients: 0, counselors: 0 }
  const alerts = data?.alerts || { pending: 0, highSeverity: 0 }
  const sessions = data?.sessions || { inRange: 0, byStatus: {} }
  const severity = data?.clientSeverity || {}
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)

  return (
    <div className="staff-overview mx-auto w-full space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="staff-page-header"
        eyebrow="Giám sát chuyên môn"
        title="Tổng quan"
        em="điều trị"
        description="Phát hiện khủng hoảng sớm và theo dõi mức độ toàn hệ thống."
      />

      <ContextAssistant capability="operations" title="Tổng hợp vận hành cùng AI" />

      {isError && (
        <EditorialCallout
          tone="rose"
          role="alert"
          label="Lỗi tải dữ liệu"
          message="Không tải được dữ liệu giám sát. Kiểm tra kết nối rồi tải lại trang."
        />
      )}

      <section
        className="ed-rise grid gap-4 sm:grid-cols-3"
        style={{ animationDelay: '80ms' }}
        aria-label="Cảnh báo cần xử lý"
      >
        <PendingAlertsTile
          pending={alerts.pending}
          high={alerts.highSeverity}
          counselorsNeedingSupervision={data?.counselorsNeedingSupervision ?? 0}
          isLoading={isLoading}
        />
        <EditorialStat
          icon={ShieldAlert}
          caption="Mức cao"
          value={isLoading ? null : alerts.highSeverity}
          severity={alerts.highSeverity > 0 ? 'severe' : null}
          hint={alerts.highSeverity > 0 ? 'Cần liên hệ trong 24 giờ.' : 'Không có ca mức cao.'}
        />
      </section>

      <EditorialSection
        title="Mức độ trầm cảm toàn hệ thống"
        meta={`${severityTotal} lượt đánh giá`}
        animationDelay={160}
      >
        {severityTotal === 0 ? (
          <EditorialEmpty
            icon={BarChart3}
            eyebrow="Chưa có dữ liệu"
            message="Chưa có đánh giá PHQ-9 nào trong hệ thống."
          />
        ) : (
          <SeverityDistribution severity={severity} total={severityTotal} />
        )}
      </EditorialSection>

      <EditorialSection title="Quy mô hệ thống" animationDelay={220}>
        <div className="grid gap-4 sm:grid-cols-3">
          <EditorialStat
            icon={Users}
            caption="Khách hàng"
            value={isLoading ? null : totals.clients}
          />
          <EditorialStat
            icon={Eye}
            caption="Tham vấn viên"
            value={isLoading ? null : totals.counselors}
          />
          <EditorialStat
            icon={Calendar}
            caption="Phiên trong kỳ"
            value={isLoading ? null : sessions.inRange}
          />
        </div>
      </EditorialSection>

      <EditorialSection title="Trạng thái phiên trị liệu" animationDelay={280}>
        {sessions.inRange === 0 ? (
          <EditorialEmpty
            icon={Calendar}
            eyebrow="Chưa có phiên"
            message="Chưa có phiên nào trong kỳ này."
          />
        ) : (
          <EditorialRowList
            stagger={300}
            increment={50}
            scroll="Danh sách trạng thái phiên trị liệu"
          >
            {Object.entries(sessions.byStatus).map(([status, count]) => (
              <EditorialRow key={status}>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[15px] text-slate-700">
                    {STATUS_LABEL[status] ?? status}
                  </span>
                  <span className="text-[17px] font-semibold tabular-nums text-slate-900">
                    {count}
                  </span>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>

      <EditorialSection title="Lối tắt giám sát" animationDelay={340}>
        <EditorialRowList stagger={360} increment={50} scroll="Danh sách lối tắt giám sát">
          {SHORTCUTS.map((s) => (
            <ShortcutRow key={s.to} {...s} />
          ))}
        </EditorialRowList>
      </EditorialSection>
    </div>
  )
}

/** The protagonist tile — rose when a crisis is waiting, calm otherwise. */
function PendingAlertsTile({ pending, high, counselorsNeedingSupervision, isLoading }) {
  const hasAlerts = !isLoading && pending > 0
  const urgent = !isLoading && high > 0
  return (
    <div
      data-testid="pending-alerts-tile"
      className={cn(
        'flex flex-col justify-between gap-5 p-6 sm:col-span-2',
        urgent ? 'rounded-2xl bg-rose-50 ring-1 ring-rose-200' : 'cbt-surface',
      )}
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {hasAlerts ? (
          <AlertTriangle
            className={cn('h-3.5 w-3.5', urgent ? 'text-rose-600' : 'text-amber-600')}
            aria-hidden="true"
          />
        ) : (
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        )}
        Cảnh báo chờ xử lý
      </div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            className={cn(
              'text-6xl font-semibold leading-none tracking-[-0.03em] tabular-nums',
              urgent ? 'text-rose-700' : 'text-slate-900',
            )}
          >
            {isLoading ? '—' : pending}
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {hasAlerts
              ? `${counselorsNeedingSupervision} tham vấn viên đang hoạt động dưới giám sát.`
              : 'Không có cảnh báo nào đang chờ.'}
          </p>
        </div>
        <Button asChild variant={urgent ? 'destructive' : 'tinted'} className="rounded-full">
          <Link to="/supervisor/threads">
            Mở triage
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </div>
  )
}

function SeverityDistribution({ severity, total }) {
  return (
    <div className="cbt-surface space-y-4 p-5" data-testid="severity-distribution">
      {/* Stacked bar — the whole population at a glance. */}
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
        {SEVERITY_ORDER.map((key) => {
          const pct = ((severity[key] ?? 0) / total) * 100
          return pct > 0 ? (
            <div key={key} className={SEVERITY_BAR[key]} style={{ width: `${pct}%` }} />
          ) : null
        })}
      </div>
      <ul className="divide-y divide-slate-900/[0.06]">
        {SEVERITY_ORDER.map((key) => {
          const count = severity[key] ?? 0
          const pct = Math.round((count / total) * 100)
          return (
            <li key={key} className="flex items-center gap-3 py-2.5">
              <span
                className={cn('h-2.5 w-2.5 shrink-0 rounded-full', SEVERITY_BAR[key])}
                aria-hidden="true"
              />
              <span className="flex-1 text-[15px] text-slate-700">{severityLabel(key)}</span>
              <span className="text-[17px] font-semibold tabular-nums text-slate-900">{count}</span>
              <span className="w-12 text-right text-sm tabular-nums text-slate-400">{pct}%</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function ShortcutRow({ to, icon: Icon, title, description }) {
  return (
    <EditorialRow interactive>
      <Link
        to={to}
        className="flex items-center gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-600/10 text-brand-700">
          <Icon className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[15px] font-medium text-slate-900">{title}</div>
          <div className="text-xs text-slate-500">{description}</div>
        </div>
        <ChevronRight className="h-4 w-4 text-slate-300" aria-hidden="true" />
      </Link>
    </EditorialRow>
  )
}
