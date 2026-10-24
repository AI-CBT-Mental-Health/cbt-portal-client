import {
  AlertTriangle,
  Calendar,
  Eye,
  Heart,
  MessageCircle,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { severityLabel } from '@/core/format'
import { useSupervisorDashboard } from '@/features/dashboard/data/useDashboard'

/** Thứ tự hiển thị phân bố mức độ — từ nặng xuống nhẹ để người giám sát nhìn đúng thứ tự ưu tiên. */
const SEVERITY_ORDER = ['severe', 'moderately-severe', 'moderate', 'mild', 'minimal']

/** Màu thanh phân bố: đậm dần theo mức độ. */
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

/**
 * @file SupervisorDashboardPage — editorial redesign (Phase 5B).
 *
 * Toàn bộ số liệu đến từ `GET /dashboard/supervisor` (`?from=&to=`): tổng bệnh
 * nhân/TVV, cảnh báo chờ xử lý, phiên theo trạng thái và phân bố mức độ.
 *
 * Thay đổi so với version cũ:
 *  - Hero `bg-eduwell` + DecorativeBlob → EditorialHero serif 44px + em.
 *  - 5 ô `cbt-stat-card` + Counter → 4 EditorialStat (chia 2 nhóm có ý nghĩa).
 *  - 2 thẻ "Phân bố" / "Trạng thái" trong Card → EditorialSection ruler-line.
 *  - 3 quick-link Card interactive → EditorialSection + EditorialRowList.
 *  - PHQ-9 bars: giữ nhưng editorial (không card wrap, chia minor/major).
 */
export function SupervisorDashboardPage() {
  const { data, isLoading, isError } = useSupervisorDashboard()

  const totals = data?.totals || { clients: 0, counselors: 0 }
  const alerts = data?.alerts || { pending: 0, highSeverity: 0 }
  const sessions = data?.sessions || { inRange: 0, byStatus: {} }
  const severity = data?.clientSeverity || {}
  const severityTotal = SEVERITY_ORDER.reduce((sum, key) => sum + (severity[key] ?? 0), 0)

  // Stats phân nhóm: nhóm "quy mô" (clients/counselors/sessions) + nhóm "rủi ro"
  // (alerts pending/high). Để 2 nhóm riêng để editorial stat grid 3-up hiển thị
  // đẹp hơn 5-up (cbt-stat-card cũ).
  const scaleStats = [
    { value: totals.clients, caption: 'Bệnh nhân', Icon: Users },
    { value: totals.counselors, caption: 'Tham vấn viên', Icon: Eye },
    { value: sessions.inRange, caption: 'Phiên trong kỳ', Icon: Calendar },
  ]
  const riskStats = [
    {
      value: alerts.pending,
      caption: 'Cảnh báo chờ',
      severity: alerts.pending > 3 ? 'severe' : alerts.pending > 0 ? 'moderate' : null,
      Icon: AlertTriangle,
    },
    {
      value: alerts.highSeverity,
      caption: 'Mức cao',
      severity: alerts.highSeverity > 0 ? 'severe' : null,
      Icon: ShieldAlert,
    },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      {isError && (
        <EditorialCallout
          tone="rose"
          label="Lỗi tải dữ liệu"
          message="Không tải được dữ liệu giám sát. Kiểm tra kết nối rồi tải lại trang."
        />
      )}

      {/* Hero */}
      <EditorialHero
        eyebrow="Một."
        title="Tổng quan"
        em="điều trị"
        description="Phát hiện khủng hoảng sớm, theo dõi hiệu quả trị liệu và phân bố mức độ toàn hệ thống."
        cta={{ label: 'Mở danh sách bệnh nhân', href: '/supervisor/clients' }}
      />

      {/* Quy mô */}
      <EditorialSection
        eyebrow="Hai."
        title="Quy mô hệ thống"
        animationDelay={120}
      >
        <div className="grid gap-8 sm:grid-cols-3">
          {scaleStats.map((s) => {
            const Icon = s.Icon
            return (
              <div key={s.caption} className="ed-rise text-center" style={{ animationDelay: '140ms' }}>
                <Icon
                  className="mx-auto h-5 w-5 text-slate-400"
                  aria-hidden="true"
                />
                <div className="mt-3">
                  <EditorialStat
                    value={isLoading ? null : s.value}
                    caption={s.caption}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Rủi ro */}
      <EditorialSection
        eyebrow="Ba."
        title="Cảnh báo cần xử lý"
        description={`${data?.counselorsNeedingSupervision ?? 0} tham vấn viên đang hoạt động dưới giám sát.`}
        animationDelay={220}
        meta={
          <Link
            to="/supervisor/threads"
            className="group inline-flex items-center gap-1 text-[12px] uppercase tracking-[0.16em] text-slate-500 hover:text-brand-700"
          >
            Mở triage
            <svg
              className="h-3 w-3 transition group-hover:translate-x-0.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        }
      >
        <div className="grid gap-8 sm:grid-cols-2">
          {riskStats.map((s) => {
            const Icon = s.Icon
            return (
              <div key={s.caption} className="ed-rise text-center" style={{ animationDelay: '240ms' }}>
                <Icon
                  className="mx-auto h-5 w-5 text-slate-400"
                  aria-hidden="true"
                />
                <div className="mt-3">
                  <EditorialStat
                    value={isLoading ? null : s.value}
                    caption={s.caption}
                    severity={s.severity}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </EditorialSection>

      {/* Phân bố mức độ */}
      <EditorialSection
        eyebrow="Bốn."
        title="Mức độ trầm cảm toàn hệ thống"
        meta={`${severityTotal} lượt đánh giá`}
        animationDelay={320}
      >
        {severityTotal === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có dữ liệu đánh giá PHQ-9 trong hệ thống."
          />
        ) : (
          <EditorialRowList stagger={340} increment={50} scroll="Danh sách mức độ trầm cảm toàn hệ thống">
            {SEVERITY_ORDER.map((key) => {
              const count = severity[key] ?? 0
              const pct = severityTotal > 0 ? Math.round((count / severityTotal) * 100) : 0
              return (
                <EditorialRow key={key}>
                  <div className="flex items-center gap-4">
                    <span
                      className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500"
                    >
                      {severityLabel(key)}
                    </span>
                    <span
                      className="text-[20px] font-medium tabular-nums text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {count}
                      <span className="ml-2 text-sm text-slate-400">{pct}%</span>
                    </span>
                    <div className="ml-auto h-2 w-40 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${SEVERITY_BAR[key]}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Trạng thái phiên */}
      <EditorialSection
        eyebrow="Năm."
        title="Trạng thái phiên trị liệu"
        animationDelay={420}
      >
        {sessions.inRange === 0 ? (
          <EditorialEmpty
            eyebrow="Yên."
            message="Chưa có phiên nào trong kỳ này."
          />
        ) : (
          <EditorialRowList stagger={440} increment={50} scroll="Danh sách trạng thái phiên trị liệu">
            {Object.entries(sessions.byStatus).map(([status, count]) => (
              <EditorialRow key={status}>
                <div className="flex items-center gap-4">
                  <span
                    className="w-32 shrink-0 text-[11px] uppercase tracking-[0.14em] text-slate-500"
                  >
                    {STATUS_LABEL[status] ?? status}
                  </span>
                  <span
                    className="text-[20px] font-medium tabular-nums text-slate-900"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    {count}
                  </span>
                  <span className="text-[12px] text-slate-400">
                    phiên trong kỳ
                  </span>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>

      {/* Quick links */}
      <EditorialSection
        eyebrow="Sáu."
        title="Lối tắt giám sát"
        animationDelay={520}
      >
        <EditorialRowList stagger={540} increment={50} scroll="Danh sách lối tắt giám sát">
          <EditorialRow interactive>
            <Link
              to="/supervisor/threads"
              className="flex items-center gap-4 focus:outline-none"
            >
              <MessageCircle className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="flex-1 min-w-0">
                <div
                  className="text-[16px] font-medium text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Threads realtime
                </div>
                <div className="text-[12px] text-slate-500">
                  Giám sát chat với crisis detection
                </div>
              </div>
              <svg className="h-3.5 w-3.5 text-slate-300" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
          </EditorialRow>
          <EditorialRow interactive>
            <Link
              to="/supervisor/reports"
              className="flex items-center gap-4 focus:outline-none"
            >
              <Heart className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="flex-1 min-w-0">
                <div
                  className="text-[16px] font-medium text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  Reports lâm sàng
                </div>
                <div className="text-[12px] text-slate-500">
                  PHQ-9 trends, completion rates theo curriculum
                </div>
              </div>
              <svg className="h-3.5 w-3.5 text-slate-300" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </Link>
          </EditorialRow>
        </EditorialRowList>
      </EditorialSection>
    </div>
  )
}