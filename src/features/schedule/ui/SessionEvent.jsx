/**
 * @file SessionEvent — one session block, shared by every calendar view.
 *
 * Apple Calendar style: a softly tinted block in the status colour with a
 * solid 3px bar on the leading edge. The tint carries status at a glance in a
 * dense week grid; the text stays dark enough to read (700 tone on 50 tint).
 * Built on the shadcn `Button` so press feedback, focus ring and keyboard
 * behaviour match every other control in the app.
 */

import { AlertTriangle, Clock, Users } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { SESSION_TYPES } from '@/features/schedule/domain/sessionTypes'
import { cn } from '@/lib/utils'

/** Leading bar + tinted fill + text tone per status. */
const STATUS_STYLES = {
  scheduled: 'border-l-brand-500 bg-brand-50 text-brand-800 hover:bg-brand-100',
  in_progress: 'border-l-amber-500 bg-amber-50 text-amber-800 hover:bg-amber-100',
  completed: 'border-l-emerald-500 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
  cancelled: 'border-l-slate-400 bg-slate-100 text-slate-500 line-through hover:bg-slate-200',
}

const STATUS_LABELS = {
  scheduled: 'Sắp tới',
  in_progress: 'Đang diễn ra',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
}

// Resets the Button's fixed height / centring so the block can fill its slot.
const BLOCK_BASE =
  'h-auto w-full items-start justify-start whitespace-normal rounded-md border-l-[3px] text-left font-normal'

function timeLabel(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

export function SessionEvent({
  session,
  variant = 'compact',
  onClick,
  isDragging = false,
  isConflicting = false,
  className,
  ...props
}) {
  const startTime = new Date(session.scheduledAt)
  const endTime = new Date(startTime.getTime() + (session.duration || 60) * 60000)
  // Bài tập không có "giờ họp": mốc là hạn nộp 23:59 hoặc giờ giao bài, nên
  // caller truyền `timeLabel` để khung giờ hiển thị đúng nghĩa thay vì khoảng
  // `23:59–00:29`.
  const startLabel = timeLabel(startTime)
  const endLabel = timeLabel(endTime)
  const timeText = session.timeLabel || `${startLabel}–${endLabel}`
  const TypeIcon = SESSION_TYPES.find((t) => t.value === session.type)?.Icon
  const tone = STATUS_STYLES[session.status] || STATUS_STYLES.scheduled
  const stateClasses = cn(
    tone,
    isConflicting && 'ring-2 ring-red-500 ring-offset-1',
    isDragging && 'opacity-50',
    className,
  )

  if (variant === 'compact') {
    return (
      <Button
        variant="ghost"
        onClick={onClick}
        className={cn(BLOCK_BASE, 'gap-1 px-1.5 py-1 text-[11px] [&_svg]:size-2.5', stateClasses)}
        title={`${session.title} (${timeText})`}
        {...props}
      >
        {isConflicting && <AlertTriangle className="mt-0.5 text-red-600" aria-label="Xung đột" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{session.title}</span>
          <span className="flex items-center gap-1 opacity-80 tabular-nums">
            <Clock aria-hidden="true" />
            {session.timeLabel || startLabel}
            {TypeIcon && <TypeIcon aria-hidden="true" />}
          </span>
        </span>
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      onClick={onClick}
      className={cn(
        BLOCK_BASE,
        'flex-col gap-1 rounded-xl px-3 py-2.5 text-sm [&_svg]:size-3',
        stateClasses,
      )}
      {...props}
    >
      <span className="flex w-full items-center justify-between gap-2">
        <span className="truncate font-semibold">{session.title}</span>
        {isConflicting && <AlertTriangle className="text-red-600" aria-label="Xung đột" />}
      </span>
      <span className="flex items-center gap-1.5 text-xs opacity-80 tabular-nums">
        <Clock aria-hidden="true" />
        {timeText}
        {TypeIcon && <TypeIcon aria-hidden="true" />}
        {session.location && <span className="truncate">{session.location}</span>}
      </span>
      {session.clientName && (
        <span className="flex items-center gap-1 text-xs opacity-80">
          <Users aria-hidden="true" />
          <span className="truncate">{session.clientName}</span>
        </span>
      )}
      <span className="mt-0.5 rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold no-underline">
        {session.statusLabel || STATUS_LABELS[session.status] || session.status}
      </span>
    </Button>
  )
}
