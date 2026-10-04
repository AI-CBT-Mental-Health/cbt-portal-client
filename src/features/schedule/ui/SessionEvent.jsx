/**
 * @file SessionEvent — card hiển thị 1 session (dùng chung các view).
 */

import { Clock, AlertTriangle, Users } from 'lucide-react'

import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { cn } from '@/lib/utils'

const STATUS_STYLES = {
  scheduled: 'border-brand-400 bg-brand-50/80 text-brand-900',
  in_progress: 'border-amber-400 bg-amber-50 text-amber-900',
  completed: 'border-emerald-400 bg-emerald-50 text-emerald-900 opacity-70',
  cancelled: 'border-red-400 bg-red-50 text-red-900 line-through opacity-50',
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
          'flex w-full items-start gap-1 rounded border-l-2 px-1.5 py-0.5 text-left text-[10px] transition',
          STATUS_STYLES[session.status] || STATUS_STYLES.scheduled,
          isConflicting && 'ring-2 ring-red-400',
          isDragging && 'opacity-50',
          onClick && 'cursor-pointer hover:shadow-md',
        )}
        title={`${session.title} (${startLabel}-${endLabel})`}
        {...props}
      >
        {isConflicting && <AlertTriangle className="h-3 w-3 shrink-0 text-red-500" />}
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold">{session.title}</div>
          <div className="flex items-center gap-1 text-[9px] opacity-80">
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
        'flex w-full flex-col gap-1 rounded-md border-2 p-2 text-left text-sm transition',
        STATUS_STYLES[session.status] || STATUS_STYLES.scheduled,
        isConflicting && 'ring-2 ring-red-400',
        isDragging && 'opacity-50',
        onClick && 'cursor-pointer hover:shadow-md',
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="truncate font-bold">{session.title}</span>
        {isConflicting && <AlertTriangle className="h-4 w-4 shrink-0 text-red-500" />}
      </div>
      <div className="flex items-center gap-2 text-xs opacity-80">
        <Clock className="h-3 w-3" />
        {startLabel}–{endLabel}
        {TypeIcon && <TypeIcon className="h-3 w-3" />}
        {session.location && <span className="truncate">{session.location}</span>}
      </div>
      {session.clientName && (
        <div className="flex items-center gap-1 text-xs opacity-80">
          <Users className="h-3 w-3" />
          <span className="truncate">{session.clientName}</span>
        </div>
      )}
      <div className="mt-1 flex items-center gap-1 text-[10px]">
        <span className="rounded-full bg-white/60 px-1.5 py-0.5 font-bold">
          {STATUS_LABELS[session.status] || session.status}
        </span>
      </div>
    </button>
  )
}