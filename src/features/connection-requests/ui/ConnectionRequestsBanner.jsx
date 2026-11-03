/**
 * ConnectionRequestsBanner — banner hiển thị trên dashboard client khi
 * có yêu cầu kết nối đang chờ hoặc mới được phản hồi.
 *
 * Mục đích (xem ADR-001 §4.2):
 *  - Cảnh báo khi client đạt cap 3 pending (cần huỷ bớt trước khi gửi thêm).
 *  - Thông báo khi có 1 request vừa được counselor chấp nhận / từ chối — kéo
 *    user vào trang "Yêu cầu của tôi" để xem chi tiết / đặt lịch.
 *
 * Phase 2 scope: chỉ đếm + thông báo trạng thái. Phase 3 sẽ bổ sung CTA
 * "Đặt buổi hẹn" ngay khi counselor accept.
 *
 * @file features/connection-requests/ui/ConnectionRequestsBanner.jsx
 */

import { AlertCircle, CheckCircle2, Clock, Loader2, Send, XCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui'
import {
  filterPending,
  useMyConnectionRequests,
} from '@/features/connection-requests/data/useConnectionRequests'

const PENDING_LIMIT = 3

/**
 * @param {object} props
 * @param {number} [props.maxAgeDays=14] - chỉ hiển thị accepted/declined trong N ngày gần
 */
export function ConnectionRequestsBanner({ maxAgeDays = 14 }) {
  const { data, isLoading, isError } = useMyConnectionRequests()
  const requests = useMemo(() => data?.requests ?? [], [data])

  const pending = useMemo(() => filterPending(requests), [requests])
  const pendingCount = pending.length

  // Đã có tham vấn viên chính thức = không còn là "chưa kết nối". Trạng thái
  // duyệt của supervisor là `approved` (xem `CK_cr_status` ở BE), `accepted`
  // chỉ còn ở luồng legacy, nên phải nhận cả hai — nếu không banner sẽ mâu
  // thuẫn với thẻ "Tham vấn viên" ngay bên dưới dashboard.
  const hasCounselor = useMemo(
    () => requests.some((r) => ['approved', 'accepted'].includes(r?.status)),
    [requests],
  )

  // `useState` lazy initializer: `Date.now()` chỉ chạy 1 lần khi banner
  // mount lần đầu → không phạm "impure in render". Khi requests đổi,
  // banner re-render nhưng cutoff giữ nguyên cho tới khi banner bị unmount
  // (chuyển trang) và mount lại — vẫn đủ chính xác vì `maxAgeDays = 14`.
  const [cutoff] = useState(() => Date.now() - maxAgeDays * 24 * 60 * 60 * 1000)

  // Tìm 1 yêu cầu "mới được phản hồi" gần nhất (approved/accepted/declined)
  // trong N ngày. Mục đích: kéo user kiểm tra nếu lỡ bỏ lỡ thông báo.
  // `approved` là trạng thái duyệt hiện hành của supervisor; `accepted` là
  // luồng legacy (bác sĩ tự nhận) nên vẫn phải nhận.
  const recentDecision = useMemo(() => {
    return requests
      .filter((r) => {
        if (!['approved', 'accepted', 'declined'].includes(r?.status)) return false
        // BE trả `respondedAt`; fallback `createdAt` nếu thiếu.
        const at = r?.respondedAt || r?.createdAt
        if (!at) return false
        return new Date(at).getTime() >= cutoff
      })
      .sort((a, b) => {
        const ta = new Date(a.respondedAt || a.createdAt).getTime()
        const tb = new Date(b.respondedAt || b.createdAt).getTime()
        return tb - ta
      })[0]
  }, [requests, cutoff])

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 text-xs text-[var(--color-muted)]">
        <Loader2 className="h-3 w-3 animate-spin" /> Đang kiểm tra yêu cầu kết nối...
      </div>
    )
  }

  if (isError) return null // Dashboard vẫn chạy bình thường.

  // Trường hợp 1: đạt cap pending
  if (pendingCount >= PENDING_LIMIT) {
    return (
      <Banner
        tone="danger"
        icon={AlertCircle}
        title={`Bạn đã đạt giới hạn ${PENDING_LIMIT} yêu cầu đang chờ`}
        description="Vui lòng huỷ bớt một yêu cầu trước khi gửi yêu cầu mới, hoặc chờ tham vấn viên phản hồi."
        cta={
          <Link to="/client/my-requests">
            <Button variant="brand" size="sm">
              Quản lý yêu cầu
            </Button>
          </Link>
        }
      />
    )
  }

  // Trường hợp 2: có 1-2 pending → nhắc nhở nhẹ
  if (pendingCount > 0) {
    return (
      <Banner
        tone="info"
        icon={Clock}
        title={`Bạn đang chờ ${pendingCount} tham vấn viên phản hồi`}
        description="Yêu cầu nào được chấp nhận trước sẽ trở thành tham vấn viên chính của bạn."
        cta={
          <Link to="/client/my-requests">
            <Button variant="outline" size="sm">
              Xem trạng thái
            </Button>
          </Link>
        }
      />
    )
  }

  // Trường hợp 3: mới có counselor phản hồi gần đây.
  // Bỏ qua khi client ĐÃ có tham vấn viên và quyết định đó là chấp nhận —
  // dashboard đã hiển thị thẻ "Tham vấn viên", banner sẽ chỉ lặp lại.
  if (recentDecision && (recentDecision.status === 'declined' || !hasCounselor)) {
    const isAccepted = ['approved', 'accepted'].includes(recentDecision.status)
    // BE trả `counselorName` (string) — fallback nếu thiếu.
    const counselorName = recentDecision.counselorName || 'Tham vấn viên của bạn'

    return (
      <Banner
        tone={isAccepted ? 'success' : 'warning'}
        icon={isAccepted ? CheckCircle2 : XCircle}
        title={
          isAccepted
            ? `${counselorName} đã chấp nhận yêu cầu kết nối!`
            : `${counselorName} đã từ chối yêu cầu kết nối`
        }
        description={
          isAccepted
            ? 'Bạn có thể liên hệ tham vấn viên qua mục phiên hoặc chat.'
            : recentDecision.declineReason
              ? `Lý do: ${recentDecision.declineReason}`
              : 'Bạn có thể gửi yêu cầu tới tham vấn viên khác.'
        }
        cta={
          <Link to="/client/my-requests">
            <Button variant="brand" size="sm">
              <Send className="h-3 w-3" /> Xem chi tiết
            </Button>
          </Link>
        }
      />
    )
  }

  // Trường hợp 4: đã có tham vấn viên chính thức → không cần banner.
  if (hasCounselor) return null

  // Trường hợp 5: client chưa có counselor + chưa gửi yêu cầu nào
  return (
    <Banner
      tone="muted"
      icon={Send}
      title="Bạn chưa kết nối với tham vấn viên nào"
      description="Khám phá hồ sơ tham vấn viên và gửi yêu cầu kết nối để bắt đầu."
      cta={
        <Link to="/client/counselors">
          <Button variant="brand" size="sm">
            Tìm tham vấn viên
          </Button>
        </Link>
      }
    />
  )
}

const TONE_CLASSES = {
  success: {
    container: 'border-emerald-200 bg-emerald-50',
    icon: 'bg-emerald-100 text-emerald-700',
    title: 'text-emerald-900',
    desc: 'text-emerald-800/80',
  },
  warning: {
    container: 'border-amber-200 bg-amber-50',
    icon: 'bg-amber-100 text-amber-700',
    title: 'text-amber-900',
    desc: 'text-amber-800/80',
  },
  danger: {
    container: 'border-rose-200 bg-rose-50',
    icon: 'bg-rose-100 text-rose-700',
    title: 'text-rose-900',
    desc: 'text-rose-800/80',
  },
  info: {
    container: 'border-sky-200 bg-sky-50',
    icon: 'bg-sky-100 text-sky-700',
    title: 'text-sky-900',
    desc: 'text-sky-800/80',
  },
  muted: {
    container: 'border-[var(--color-border)] bg-[var(--color-surface-2)]',
    icon: 'bg-brand-100 text-brand-700',
    title: 'text-[var(--color-text)]',
    desc: 'text-[var(--color-muted)]',
  },
}

/**
 * @param {object} props
 * @param {'success'|'warning'|'danger'|'info'|'muted'} props.tone
 * @param {import('lucide-react').LucideIcon} props.icon
 * @param {string} props.title
 * @param {string} [props.description]
 * @param {import('react').ReactNode} [props.cta]
 */
function Banner({ tone, icon: Icon, title, description, cta }) {
  const cls = TONE_CLASSES[tone] || TONE_CLASSES.muted
  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-lg border p-3 sm:p-4 ${cls.container}`}
    >
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls.icon}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <div className={`text-sm font-semibold ${cls.title}`}>{title}</div>
        {description && <p className={`mt-0.5 text-xs ${cls.desc}`}>{description}</p>}
      </div>
      {cta && <div className="shrink-0">{cta}</div>}
    </div>
  )
}
