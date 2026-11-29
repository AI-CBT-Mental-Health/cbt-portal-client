import { AlertTriangle, CalendarClock, ChevronRight, ShieldCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  Badge,
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { useTherapistDashboard } from '@/features/dashboard/data/useDashboard'
import { formatTime } from '@/features/schedule/domain/calendarUtils'
import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { getCurrentUser } from '@/stores/authStore'

const STATUS_LABEL = {
  completed: { text: 'Hoàn thành', className: 'text-emerald-700' },
  cancelled: { text: 'Đã huỷ', className: 'text-rose-700' },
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

function sessionDateLabel(value) {
  return new Date(value).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function sessionTypeLabel(type) {
  return SESSION_TYPES.find((t) => t.value === type)?.label || type
}

/**
 * Protagonist tile: the very next session. Large time, client, type and one
 * action — the therapist should know what happens next without scanning.
 */
function NextSessionTile({ session, isLoading }) {
  return (
    <div className="cbt-surface flex flex-col justify-between gap-6 p-6 sm:col-span-2">
      <div className="text-xs font-semibold text-slate-500">Buổi hẹn tiếp theo</div>
      {session ? (
        <div className="flex items-center gap-5">
          <div className="text-5xl font-semibold leading-none tracking-[-0.03em] text-slate-900 tabular-nums">
            {formatTime(session.scheduledAt)}
            <span className="mt-2 block text-sm font-medium tracking-normal text-slate-500">
              {sessionDateLabel(session.scheduledAt)}
            </span>
          </div>
          <div className="min-w-0 border-l border-slate-900/[0.08] pl-5">
            <div className="truncate text-xl font-semibold leading-tight text-slate-900">
              {session.clientName || session.title || 'Buổi hẹn'}
            </div>
            <div className="mt-1 truncate text-sm text-slate-600">
              {sessionTypeLabel(session.type)}
              {session.durationMin ? ` · ${session.durationMin} phút` : ''}
            </div>
          </div>
        </div>
      ) : (
        <p className="max-w-md text-base leading-relaxed text-slate-600">
          {isLoading ? 'Đang tải lịch…' : 'Chưa có buổi hẹn nào sắp tới.'}
        </p>
      )}
      <Button asChild variant="tinted" size="sm" className="self-start rounded-full">
        <Link
          to={
            session
              ? `/therapist/schedule?date=${new Date(session.scheduledAt).getFullYear()}-${String(new Date(session.scheduledAt).getMonth() + 1).padStart(2, '0')}-${String(new Date(session.scheduledAt).getDate()).padStart(2, '0')}&view=day&sessionId=${encodeURIComponent(session.id)}`
              : '/therapist/schedule'
          }
        >
          Mở lịch hẹn
          <ChevronRight aria-hidden="true" />
        </Link>
      </Button>
    </div>
  )
}

/** Alert count tile — turns rose when something waits for a decision. */
function AlertsTile({ count, isLoading }) {
  const hasAlerts = !isLoading && count > 0
  return (
    <div
      className={
        hasAlerts
          ? 'flex flex-col justify-between gap-4 rounded-2xl bg-rose-50 p-6 ring-1 ring-rose-200'
          : 'cbt-surface flex flex-col justify-between gap-4 p-6'
      }
    >
      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
        {hasAlerts ? (
          <AlertTriangle className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
        ) : (
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
        )}
        Cảnh báo chờ xử lý
      </div>
      <div
        className={`text-5xl font-semibold leading-none tracking-[-0.03em] tabular-nums ${
          hasAlerts ? 'text-rose-700' : 'text-slate-900'
        }`}
      >
        {isLoading ? '—' : count}
      </div>
      <p className="text-sm leading-relaxed text-slate-600">
        {hasAlerts ? 'Xem chi tiết bên dưới.' : 'Không có gì cần xử lý.'}
      </p>
    </div>
  )
}

function UpcomingList({ sessions }) {
  if (sessions.length === 0) {
    return (
      <EditorialEmpty
        icon={CalendarClock}
        eyebrow="Chưa có buổi hẹn"
        message="Tạo lịch ở trang Lịch hẹn để khách hàng đặt buổi."
      />
    )
  }
  return (
    <EditorialRowList stagger={300} increment={60}>
      {sessions.map((item) => {
        const status = STATUS_LABEL[item.status] || { text: 'Sắp tới', className: 'text-brand-700' }
        return (
          <EditorialRow key={item.id}>
            <div className="flex items-center gap-4">
              <div className="w-24 shrink-0">
                <div className="text-[17px] font-semibold leading-tight tabular-nums text-slate-900">
                  {formatTime(item.scheduledAt)}
                </div>
                <div className="text-xs text-slate-500 tabular-nums">
                  {sessionDateLabel(item.scheduledAt)}
                  {item.durationMin ? ` · ${item.durationMin} phút` : ''}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium text-slate-900">
                  {item.clientName || item.title || 'Buổi hẹn'}
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-500">
                  {sessionTypeLabel(item.type)}
                </div>
              </div>
              <span className={`shrink-0 text-xs font-semibold ${status.className}`}>
                {status.text}
              </span>
            </div>
          </EditorialRow>
        )
      })}
    </EditorialRowList>
  )
}

function AlertList({ alerts }) {
  if (alerts.length === 0) {
    return (
      <EditorialEmpty
        icon={ShieldCheck}
        eyebrow="Mọi thứ ổn"
        message="Không có cảnh báo nào đang chờ."
      />
    )
  }
  return (
    <EditorialRowList stagger={400} increment={50}>
      {alerts.map((a) => {
        const isHigh = a.severity === 'high' || a.severity === 'severe'
        return (
          <EditorialRow key={a.id}>
            <div className="flex items-start gap-3">
              <AlertTriangle
                className={`mt-0.5 h-4 w-4 shrink-0 ${isHigh ? 'text-rose-600' : 'text-amber-500'}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="text-[15px] font-medium text-slate-900">
                  {a.title || 'Cảnh báo'}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {a.type === 'crisis' || a.type === 'chat_risk'
                    ? 'Phát hiện tự động · Cần xác minh'
                    : 'Cảnh báo lâm sàng'}
                  {a.createdAt ? ` · ${new Date(a.createdAt).toLocaleString('vi-VN')}` : ''}
                </p>
                {a.description && (
                  <p className="mt-0.5 text-[13px] leading-relaxed text-slate-600">
                    {a.description}
                  </p>
                )}
              </div>
              <Badge variant={isHigh ? 'destructive' : 'warning'} className="shrink-0">
                {{
                  critical: 'Nghiêm trọng',
                  high: 'Cao',
                  medium: 'Trung bình',
                  moderate: 'Trung bình',
                  low: 'Thấp',
                }[a.severity] || 'Chưa xác định'}
              </Badge>
            </div>
          </EditorialRow>
        )
      })}
    </EditorialRowList>
  )
}

function ClientSeverityList({ clients }) {
  if (clients.length === 0) {
    return (
      <EditorialEmpty
        icon={Users}
        eyebrow="Chưa có khách hàng"
        message="Khách hàng được giao cho bạn sẽ xuất hiện ở đây."
      />
    )
  }
  return (
    <EditorialRowList stagger={500} increment={50}>
      {clients.map((c) => {
        const phq = c.phq9Score
        const severity = c.severity || (phq != null ? phq9LevelFromScore(phq) : null)
        return (
          <EditorialRow key={c.id} as="li" className="p-0 sm:p-0">
            <Link
              to="/therapist/clients"
              className="group flex min-h-14 items-center gap-4 px-4 py-3 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] sm:px-5"
            >
              <span
                className="w-12 shrink-0 text-2xl font-semibold leading-none tracking-[-0.02em] tabular-nums"
                style={{ color: severity ? severityColor(severity) : undefined }}
              >
                {phq != null ? phq : '—'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-mono text-[13px] text-slate-900">
                  {c.anonCode || c.id}
                </span>
                <span className="block truncate text-xs text-slate-500">
                  {severity ? severityLabel(severity) : c.severityLabel || 'Chưa đánh giá'}
                </span>
              </span>
              <span className="hidden shrink-0 text-right text-xs text-slate-500 tabular-nums sm:block">
                {c.totalSessions ?? 0} buổi
                {c.lastSessionAt &&
                  ` · ${new Date(c.lastSessionAt).toLocaleDateString('vi-VN', {
                    day: '2-digit',
                    month: '2-digit',
                  })}`}
              </span>
              <ChevronRight
                className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </EditorialRow>
        )
      })}
    </EditorialRowList>
  )
}

/**
 * @file TherapistDashboardPage — "Hôm nay" của tham vấn viên.
 *
 * Nhân vật chính: buổi hẹn kế tiếp + cảnh báo đang chờ. Hai tile này đứng đầu
 * trang (bento giống client dashboard); số liệu phụ, danh sách buổi hẹn và
 * khách hàng theo mức độ PHQ-9 nằm bên dưới dạng inset grouped list.
 *
 * Data: `useTherapistDashboard()` → counts + upcomingSessions + clients + pendingAlerts.
 */
export function TherapistDashboardPage() {
  const user = getCurrentUser()
  const { data, isLoading, isError } = useTherapistDashboard()

  const counts = data?.counts || { clients: 0, pendingAlerts: 0, upcomingSessions: 0 }
  const upcoming = data?.upcomingSessions || []
  const clients = data?.clients || []
  const pendingAlerts = data?.pendingAlerts || []
  const nextSession = upcoming.find((s) => !STATUS_LABEL[s.status]) ?? null

  const firstName = user?.fullName?.split(' ').pop() ?? 'bạn'
  const dateLabel = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  if (isError) {
    return (
      <div className="mx-auto w-full max-w-5xl py-6 sm:py-8">
        <EditorialCallout
          tone="rose"
          label="Lỗi tải dữ liệu"
          message="Không tải được dữ liệu tổng quan. Kiểm tra kết nối rồi tải lại trang."
        />
      </div>
    )
  }

  return (
    <div className="care-dashboard care-therapist-dashboard mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <header className="care-welcome-heading">
        <div>
          <p className="care-eyebrow">Không gian chuyên môn</p>
          <h1>Chào {firstName}, một ngày đồng hành mới</h1>
          <p>Chăm sóc khách hàng, phát triển chương trình và theo dõi tiến trình tại một nơi.</p>
        </div>
        <span className="care-date">{dateLabel}</span>
      </header>
      <section className="care-studio-banner" aria-label="Quản lý chương trình">
        <div>
          <span className="care-studio-kicker">MIND · DÀNH CHO THAM VẤN VIÊN</span>
          <h2>
            Chuyên môn của bạn.
            <br />
            Hành trình riêng của mỗi người.
          </h2>
          <p>Xây dựng chương trình CBT và điều chỉnh nội dung theo nhu cầu của khách hàng.</p>
          <Link to="/therapist/courses?tab=personal" className="care-primary-link">
            Quản lý chương trình <ChevronRight size={17} aria-hidden="true" />
          </Link>
        </div>
        <img src="/images/dashboard/therapist-workspace.webp" alt="" width="480" height="300" />
      </section>

      <section aria-label="Hôm nay" className="ed-rise grid gap-4 sm:grid-cols-3">
        <NextSessionTile session={nextSession} isLoading={isLoading} />
        <AlertsTile count={counts.pendingAlerts} isLoading={isLoading} />
      </section>

      <section aria-label="Số liệu" className="ed-rise grid grid-cols-2 gap-4">
        <EditorialStat
          icon={Users}
          value={isLoading ? null : counts.clients}
          caption="Khách hàng đang theo dõi"
        />
        <EditorialStat
          icon={CalendarClock}
          value={isLoading ? null : counts.upcomingSessions}
          caption="Phiên sắp tới"
        />
      </section>

      {pendingAlerts.length > 0 && (
        <EditorialSection title="Cảnh báo cần xử lý" meta={`${pendingAlerts.length} mục`}>
          <AlertList alerts={pendingAlerts} />
        </EditorialSection>
      )}

      <EditorialSection title="Buổi hẹn sắp tới" meta={`${upcoming.length} buổi`}>
        <UpcomingList sessions={upcoming} />
      </EditorialSection>

      <EditorialSection
        title="Khách hàng theo mức độ"
        description="Sắp theo điểm PHQ-9 gần nhất."
        meta={
          <Button asChild variant="ghost" size="sm" className="text-brand-700">
            <Link to="/therapist/clients">
              Xem tất cả
              <ChevronRight aria-hidden="true" />
            </Link>
          </Button>
        }
      >
        <ClientSeverityList clients={clients} />
      </EditorialSection>

      <ContextAssistant capability="overview" title="Chuẩn bị công việc cùng AI" />

      {pendingAlerts.length === 0 && (
        <EditorialSection title="Cảnh báo cần xử lý">
          <AlertList alerts={pendingAlerts} />
        </EditorialSection>
      )}
    </div>
  )
}
