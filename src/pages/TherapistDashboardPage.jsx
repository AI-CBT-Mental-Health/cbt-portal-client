import { AlertTriangle, Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Badge,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { useTherapistDashboard } from '@/features/dashboard/data/useDashboard'
import { formatTime } from '@/features/schedule/domain/calendarUtils'
import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file TherapistDashboardPage — editorial redesign (Phase 2a).
 *
 * Thay đổi:
 *  - Bỏ hero `bg-eduwell` + DecorativeBlob → EditorialHero serif 44px.
 *  - Bỏ `cbt-stat-card` grid → EditorialStat 3-up với serif 42px tabular-nums.
 *  - Bỏ `<Card>` cho 3 section → EditorialSection ruler-line.
 *  - Bỏ box-row cho upcoming sessions → EditorialRowList divide-y.
 *  - Bỏ `<table>` cho clients list → EditorialRowList + EditorialRow.
 *  - Bỏ pill badge "Hoàn thành" rộng → inline dot + caption ngắn.
 *  - CTA từ Button/link đặc → EditorialHero inline-link stroke-only arrow.
 *
 * Data: `useTherapistDashboard()` trả về counts + upcomingSessions +
 * clients + pendingAlerts (BE filter `assignedCounselorId = req.user.id`).
 */
export function TherapistDashboardPage() {
  const user = getCurrentUser()
  const { data, isLoading, isError } = useTherapistDashboard()

  const counts = data?.counts || { clients: 0, pendingAlerts: 0, upcomingSessions: 0 }
  const upcoming = data?.upcomingSessions || []
  const clients = data?.clients || []
  const pendingAlerts = data?.pendingAlerts || []

  const firstName = user?.fullName?.split(' ').pop() ?? 'bạn'

  if (isError) {
    return (
      <div className="mx-auto max-w-4xl">
        <EditorialCallout
          tone="rose"
          label="Lỗi tải dữ liệu"
          message="Không tải được dữ liệu dashboard. Kiểm tra kết nối rồi tải lại trang."
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-12">
      {/* Hero — Editorial */}
      <EditorialHero
        eyebrow="Một."
        title={`Chào ${firstName}, đây là`}
        em={isLoading ? '... ' : 'hôm nay'}
        description="Tổng quan hoạt động trị liệu của bạn."
        cta={{ label: 'Mở lịch hẹn', href: '/therapist/schedule' }}
      />

      {/* Stats — 3 EditorialStat */}
      <section
        className="ed-rise grid gap-8 md:grid-cols-3"
        style={{ animationDelay: '120ms' }}
      >
        <EditorialStat
          value={isLoading ? null : counts.clients}
          caption="Khách hàng đang theo dõi"
        />
        <EditorialStat
          value={isLoading ? null : counts.upcomingSessions}
          caption="Phiên sắp tới"
        />
        <EditorialStat
          value={isLoading ? null : counts.pendingAlerts}
          caption="Cảnh báo chờ xử lý"
          severity={
            counts.pendingAlerts > 0
              ? counts.pendingAlerts > 3
                ? 'severe'
                : 'moderate'
              : null
          }
        />
      </section>

      {/* Upcoming sessions + alerts — 2-up */}
      <div className="grid gap-12 lg:grid-cols-5">
        <EditorialSection
          eyebrow="Hai."
          title="Buổi hẹn sắp tới"
          meta={`${upcoming.length} buổi`}
          animationDelay={200}
          className="lg:col-span-3"
        >
          {upcoming.length === 0 ? (
            <EditorialEmpty
              eyebrow="Mới."
              message="Chưa có buổi hẹn nào. Tạo lịch ở trang Lịch."
              cta={<Link to="/therapist/schedule" className="text-[14px] font-medium text-brand-700 hover:underline">Mở lịch →</Link>}
            />
          ) : (
            <EditorialRowList stagger={300} increment={60} scroll="Danh sách buổi hẹn sắp tới">
              {upcoming.map((item) => {
                const time = formatTime(item.scheduledAt)
                const typeLabel =
                  SESSION_TYPES.find((t) => t.value === item.type)?.label || item.type
                return (
                  <EditorialRow key={item.id} size="md">
                    <div className="flex items-center gap-4">
                      <div className="flex w-16 shrink-0 flex-col items-start">
                        <span
                          className="text-[22px] font-medium leading-tight tabular-nums text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {time}
                        </span>
                        <span className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-slate-400">
                          {item.durationMin ? `${item.durationMin}p` : '—'}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0 border-l border-slate-200 pl-4">
                        <div
                          className="truncate text-[16px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {item.clientName || item.title || 'Buổi hẹn'}
                        </div>
                        <div className="mt-1 truncate text-[12px] text-slate-500">
                          {typeLabel}
                        </div>
                      </div>
                      {item.status === 'completed' && (
                        <span className="text-[11px] uppercase tracking-[0.14em] text-emerald-600">
                          Hoàn thành
                        </span>
                      )}
                      {item.status === 'cancelled' && (
                        <span className="text-[11px] uppercase tracking-[0.14em] text-rose-600">
                          Đã huỷ
                        </span>
                      )}
                      {!['completed', 'cancelled'].includes(item.status) && (
                        <span className="text-[11px] uppercase tracking-[0.14em] text-brand-700">
                          Sắp tới
                        </span>
                      )}
                    </div>
                  </EditorialRow>
                )
              })}
            </EditorialRowList>
          )}
        </EditorialSection>

        <EditorialSection
          eyebrow="Ba."
          title="Cảnh báo cần xử lý"
          meta={`${pendingAlerts.length} mục`}
          animationDelay={300}
          className="lg:col-span-2"
        >
          {pendingAlerts.length === 0 ? (
            <EditorialEmpty
              eyebrow="Yên."
              message="Không có cảnh báo nào đang chờ."
            />
          ) : (
            <EditorialRowList stagger={400} increment={50} scroll="Danh sách cảnh báo cần xử lý">
              {pendingAlerts.map((a) => {
                const severity =
                  a.severity === 'high' || a.severity === 'severe'
                    ? 'rose'
                    : 'amber'
                return (
                  <EditorialRow key={a.id} interactive>
                    <div className="flex items-start gap-3">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: severity === 'rose' ? '#ef4444' : '#f59e0b' }}
                      />
                      <div className="min-w-0 flex-1">
                        <div
                          className="text-[15px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {a.title || 'Cảnh báo'}
                        </div>
                        {a.description && (
                          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                            {a.description}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={severity === 'rose' ? 'destructive' : 'warning'}
                        className="shrink-0"
                      >
                        {a.severity}
                      </Badge>
                    </div>
                  </EditorialRow>
                )
              })}
            </EditorialRowList>
          )}
        </EditorialSection>
      </div>

      {/* Clients by severity */}
      <EditorialSection
        eyebrow="Bốn."
        title="Bệnh nhân theo mức độ"
        meta={
          <Link
            to="/therapist/clients"
            className="group inline-flex items-center gap-1 text-[12px] uppercase tracking-[0.16em] text-slate-500 hover:text-brand-700"
          >
            Xem tất cả
            <svg className="h-3 w-3 transition group-hover:translate-x-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </Link>
        }
        animationDelay={400}
      >
        {clients.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message="Chưa có bệnh nhân nào được giao cho bạn."
          />
        ) : (
          <EditorialRowList stagger={500} increment={50} scroll="Danh sách bệnh nhân theo mức độ">
            {clients.map((c) => {
              const phq = c.phq9Score
              const severity =
                c.severity || (phq != null ? phq9LevelFromScore(phq) : null)
              return (
                <EditorialRow key={c.id} interactive>
                  <div className="flex items-center gap-4">
                    <span
                      className="w-32 shrink-0 font-mono text-[12px] text-slate-500"
                      style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                    >
                      {c.anonCode || c.id}
                    </span>
                    <span
                      className="text-[28px] font-medium leading-none tabular-nums"
                      style={{
                        fontFamily: 'var(--font-serif)',
                        color: severity ? severityColor(severity) : '#0f172a',
                      }}
                    >
                      {phq != null ? phq : '—'}
                      <span className="ml-1 text-sm text-slate-400">/27</span>
                    </span>
                    <span className="flex-1 text-[14px] text-slate-600">
                      {severity
                        ? severityLabel(severity)
                        : c.severityLabel || '—'}
                    </span>
                    <span className="w-20 text-right text-[12px] uppercase tracking-[0.14em] text-slate-400 tabular-nums">
                      {c.totalSessions ?? 0} buổi
                    </span>
                    <span className="w-24 text-right text-[12px] text-slate-500 tabular-nums">
                      {c.lastSessionAt
                        ? new Date(c.lastSessionAt).toLocaleDateString('vi-VN', {
                            day: '2-digit',
                            month: '2-digit',
                          })
                        : '—'}
                    </span>
                  </div>
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        )}
      </EditorialSection>
    </div>
  )
}

/**
 * Map PHQ-9 score (0-27) sang severity level canonical.
 * @param {number} score
 * @returns {'none'|'mild'|'moderate'|'moderately_severe'|'severe'}
 */
function phq9LevelFromScore(score) {
  if (score <= 4) return 'none'
  if (score <= 9) return 'mild'
  if (score <= 14) return 'moderate'
  if (score <= 19) return 'moderately_severe'
  return 'severe'
}
