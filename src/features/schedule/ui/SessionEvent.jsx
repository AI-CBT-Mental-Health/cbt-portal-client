/**
 * @file SessionEvent — card hiển thị 1 session (dùng chung các view).
 *
 * EDITORIAL REDESIGN (Phase 4.5):
 *  - Compact card: `rounded` + `bg-brand-50/80` (gradient nhẹ) + `hover:shadow-md`
 *    → `border-l-2` hairline editorial + `bg-white` + tone-on-tone. Mỗi trạng
 *    thái (scheduled / in_progress / completed / cancelled) giờ chỉ là **color
 *    of the left bar** + **text-700 tone** — không bg nặng.
 *  - Detailed card: `border-2` nặng → `border-l-2` hairline + `bg-white` +
 *    hairline `border-y` cho 2k cạnh còn lại.
 *  - Status pill ở detailed: giữ `rounded-full` (đây là badge, không phải card).
 *
 * Vì sao: session calendar trong tuần có 5-15 card cùng lúc, gradient nền
 * làm grid rối mắt — editorial để "khối nào đang được chú ý" hiện rõ qua
 * left bar 2px thay vì nguyên 1 ô màu.
 */

import { Clock, AlertTriangle, Users } from 'lucide-react'

import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { cn } from '@/lib/utils'

/** Hairline left bar + text tone theo trạng thái. */
const STATUS_STYLES = {
  scheduled: 'border-l-brand-500 text-brand-700',
  in_progress: 'border-l-amber-500 text-amber-700',
  completed: 'border-l-emerald-500 text-emerald-700',
  cancelled: 'border-l-red-500 text-red-700 line-through',
}

const STATUS_LABELS = {
  scheduled: 'Sắp tới',
  in_progress: 'Đang diễn ra',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
}

export function SessionEvent({
  session,
  variant = 'compact',
  onClick,
  isDragging = false,
  isConflicting = false,
  ...props
}) {
  const startTime = new Date(session.scheduledAt)
  const endTime = new Date(startTime.getTime() + (session.duration || 60) * 60000)
  const startLabel = `${String(startTime.getHours()).padStart(2, '0')}:${String(startTime.getMinutes()).padStart(2, '0')}`
  const endLabel = `${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`
  // Icon theo loại buổi (video / tại phòng / chat ẩn danh).
  const TypeIcon = SESSION_TYPES.find((t) => t.value === session.type)?.Icon

  if (variant === 'compact') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={cn(
          'flex w-full items-start gap-1 border-l-2 bg-white px-1.5 py-0.5 text-left text-[10px] text-slate-700 transition',
          STATUS_STYLES[session.status] || STATUS_STYLES.scheduled,
          isConflicting && 'ring-2 ring-red-500',
          isDragging && 'opacity-50',
          onClick && 'cursor-pointer hover:bg-slate-50',
        )}
        title={`${session.title} (${startLabel}-${endLabel})`}
        {...props}
      >
        {isConflicting && <AlertTriangle className="h-3 w-3 shrink-0 text-red-500" />}
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold tabular-nums">{session.title}</div>
          <div className="flex items-center gap-1 text-[9px] text-slate-500 tabular-nums">
            <Clock className="h-2.5 w-2.5" />
            {startLabel}
            {TypeIcon && <TypeIcon className="h-2.5 w-2.5" />}
          </div>
        </div>
      </button>
    )
  }

  // Detailed variant (for ListView and Modal)
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex w-full flex-col gap-1 border-l-2 border-y border-slate-200 bg-white px-3 py-2 text-left text-sm text-slate-700 transition',
        STATUS_STYLES[session.status] || STATUS_STYLES.scheduled,
        isConflicting && 'ring-2 ring-red-500',
        isDragging && 'opacity-50',
        onClick && 'cursor-pointer hover:bg-slate-50',
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-semibold">{session.title}</span>
        {isConflicting && <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />}
      </div>
      <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
        <Clock className="h-3 w-3" />
        {startLabel}–{endLabel}
        {TypeIcon && <TypeIcon className="h-3 w-3" />}
        {session.location && <span className="truncate">{session.location}</span>}
      </div>
      {session.clientName && (
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <Users className="h-3 w-3" />
          <span className="truncate">{session.clientName}</span>
        </div>
      )}
      <div className="mt-1 flex items-center gap-1 text-[10px]">
        <span
          className={cn(
            'rounded-full bg-slate-100 px-1.5 py-0.5 font-semibold uppercase tracking-[0.14em] text-slate-600',
            // Text tone theo trạng thái
            session.status === 'scheduled' && 'bg-brand-50 text-brand-700',
            session.status === 'in_progress' && 'bg-amber-50 text-amber-700',
            session.status === 'completed' && 'bg-emerald-50 text-emerald-700',
            session.status === 'cancelled' && 'bg-red-50 text-red-700',
          )}
        >
          {STATUS_LABELS[session.status] || session.status}
        </span>
      </div>
    </button>
  )
}
