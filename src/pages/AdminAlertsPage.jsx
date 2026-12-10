import { AlertTriangle, CheckCircle2, Clock, Shield, ShieldAlert, Siren } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
} from '@/components/ui'
import { formatDateTime } from '@/core/format'
import { useAlerts, useAlertStats } from '@/features/alerts/data/useAlerts'
import { cn } from '@/lib/utils'

const STATUS_LABEL = {
  pending: 'Chờ xử lý',
  acknowledged: 'Đã tiếp nhận',
  resolved: 'Đã xử lý',
  dismissed: 'Đã bỏ qua',
}

/** Icon + màu theo `severity` — đây là trường duy nhất BE bảo đảm có mặt. */
const SEVERITY_UI = {
  high: {
    icon: Siren,
    ring: 'bg-rose-100 text-rose-700',
    badge: 'destructive',
    label: 'Khủng hoảng',
  },
  medium: {
    icon: AlertTriangle,
    ring: 'bg-amber-100 text-amber-700',
    badge: 'warning',
    label: 'Cảnh báo',
  },
  low: {
    icon: Shield,
    ring: 'bg-sky-100 text-sky-700',
    badge: 'info',
    label: 'Theo dõi',
  },
}

/** Gợi ý hành động theo loại alert — không phải dữ liệu từ server. */
const TYPE_ACTION = {
  crisis: 'Liên hệ bệnh nhân ngay, đảm bảo đã nhận hotline 111/115, tạo Kế hoạch an toàn',
  chat_risk: 'Xem lại nội dung chat và liên hệ bệnh nhân trong 24 giờ',
  phq9: 'Xem lại kết quả với tham vấn viên phụ trách',
  assessment: 'Xem lại kết quả đánh giá với tham vấn viên phụ trách',
  supervision: 'Nhắc nhở tham vấn viên xem lại ghi chú',
  engagement: 'Gửi nhắc nhở bệnh nhân',
}

/**
 * @file AdminAlertsPage — editorial redesign (Phase 5B).
 *
 * Nguồn: `GET /alerts` (cùng bảng mà `POST /crisis/detect` và tham vấn viên ghi
 * vào). Trước đây là 6 alert ghi cứng trong component — tức các bệnh nhân
 * **không tồn tại** được trình bày như sự thật trên màn hình quản trị.
 *
 * Thay đổi:
 *  - 4 ô Card stat → 4 EditorialStat grid 4-up.
 *  - Filter cbt-filter-pill → EditorialTabBar underline.
 *  - Alert row trong Card border-l-4 → EditorialRow divide-y với severity icon.
 *  - Gợi ý/xử lý callout → inline italic text (editorial restraint).
 *
 * Trang này chỉ đọc; thao tác triage ( acknowledge / resolve / dismiss ) nằm ở
 * `/supervisor/threads` vì BE giới hạn `PATCH /alerts/:id` cho supervisor + admin.
 */
export function AdminAlertsPage() {
  const [tab, setTab] = useState('pending')
  const { alerts, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage } = useAlerts({
    status: tab === 'all' ? undefined : tab,
  })

  // Số đếm lấy từ BE (`/alerts/stats/triage`) — đếm client-side trên danh
  // sách đã phân trang sẽ chỉ ra số của các trang đã tải, sai khi có trang 2+.
  const { data: alertStats } = useAlertStats()
  const byStatus = alertStats?.byStatus ?? {}
  const bySeverity = alertStats?.bySeverity ?? {}

  const activeCount = byStatus.pending ?? 0
  const crisisCount = bySeverity.high ?? 0
  const closedCount = (byStatus.resolved ?? 0) + (byStatus.dismissed ?? 0)
  const totalCount = Object.values(byStatus).reduce((sum, n) => sum + n, 0)

  const stats = [
    // `bySeverity.high` đếm MỌI alert mức cao (kể cả đã đóng). Muốn số
    // "đang mở" theo cặp (severity × status) cần endpoint riêng — hiện BE
    // chỉ trả 2 chiều độc lập, nên caption ghi rõ phạm vi.
    {
      value: crisisCount,
      caption: 'Mức khủng hoảng',
      Icon: Siren,
      severity: crisisCount > 0 ? 'severe' : null,
    },
    {
      value: activeCount,
      caption: 'Chờ xử lý',
      Icon: AlertTriangle,
      severity: activeCount > 0 ? 'moderate' : null,
    },
    { value: closedCount, caption: 'Đã đóng', Icon: CheckCircle2, severity: null },
    { value: totalCount, caption: 'Tổng', Icon: ShieldAlert, severity: null },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        title="Cảnh báo"
        em="hệ thống"
        description="Theo dõi các sự kiện quan trọng: khủng hoảng, phát hiện ngôn ngữ trong chat, thay đổi mức độ đánh giá."
      />

      {/* Stats — editorial 4-up */}
      <EditorialSection title="Phân bố trạng thái" animationDelay={120}>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => {
            const Icon = s.Icon
            return (
              <div
                key={s.caption}
                className="ed-rise text-center"
                style={{ animationDelay: '140ms' }}
              >
                <Icon className="mx-auto h-5 w-5 text-slate-400" aria-hidden="true" />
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

      {/* Tabs + list */}
      <EditorialSection title="Danh sách" animationDelay={220}>
        <EditorialTabBar
          tabs={[
            { id: 'pending', label: 'Chờ xử lý' },
            { id: 'acknowledged', label: 'Đã tiếp nhận' },
            { id: 'resolved', label: 'Đã xử lý' },
            { id: 'all', label: 'Tất cả' },
          ]}
          active={tab}
          onChange={setTab}
        />

        <div className="mt-6">
          {isLoading ? (
            <EditorialEmpty eyebrow="Tải..." message="Đang lấy cảnh báo." />
          ) : alerts.length === 0 ? (
            <EditorialEmpty
              eyebrow="Yên."
              message="Trạng thái này không có sự kiện nào được ghi nhận."
            />
          ) : (
            <EditorialRowList
              stagger={240}
              increment={50}
              scroll="Danh sách"
              onLoadMore={fetchNextPage}
              hasMore={hasNextPage}
              isLoadingMore={isFetchingNextPage}
            >
              {alerts.map((a) => {
                const ui = SEVERITY_UI[a.severity] ?? SEVERITY_UI.low
                const Icon = ui.icon
                const closed = a.status === 'resolved' || a.status === 'dismissed'
                const action = TYPE_ACTION[a.type]

                return (
                  <EditorialRow key={a.id} className={closed ? 'opacity-60' : ''}>
                    <div className="flex items-start gap-4">
                      <div
                        className={cn(
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl',
                          ui.ring,
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[15px] font-medium text-slate-900">{a.title}</div>
                        {a.description && (
                          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                            {a.description}
                          </p>
                        )}
                        {a.clientId && (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Bệnh nhân:{' '}
                            <span
                              className="font-mono text-slate-600"
                              style={{ fontFamily: 'var(--font-mono, ui-monospace)' }}
                            >
                              {a.clientName || 'Thân chủ'}
                              {a.clientCode ? ` · ${a.clientCode}` : ''}
                            </span>
                          </p>
                        )}
                        {action && !closed && (
                          <p className="mt-2 text-[12px] italic text-amber-700">
                            ⚡ Gợi ý: {action}
                          </p>
                        )}
                        {a.resolutionNotes && (
                          <p className="mt-2 text-[12px] text-emerald-700">
                            ✓ Xử lý: {a.resolutionNotes}
                          </p>
                        )}
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" />
                          <span>{formatDateTime(a.triggeredAt ?? a.createdAt)}</span>
                          <span>·</span>
                          <span>{STATUS_LABEL[a.status] ?? a.status}</span>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <Badge variant={ui.badge}>{ui.label}</Badge>
                        <Badge variant="info">{a.type}</Badge>
                      </div>
                    </div>
                  </EditorialRow>
                )
              })}
            </EditorialRowList>
          )}
        </div>
      </EditorialSection>
    </div>
  )
}
