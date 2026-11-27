/**
 * @file DayView — timeline cho 1 ngày (giống WeekView nhưng chỉ 1 cột).
 *
 * Bấm ô trống để tạo buổi hẹn mới ở giờ đó (xem `WeekView` để biết vì sao
 * phải kiểm tra `active` trước khi mở form).
 */

import { useDraggable, useDroppable, useDndContext } from '@dnd-kit/core'
import { useMemo } from 'react'

import { SessionEvent } from './SessionEvent'

import { getHour, getMinute, formatVietnamese } from '@/features/schedule/domain/calendarUtils'
import { cn } from '@/lib/utils'

const HOUR_HEIGHT = 80 // px per hour (taller for detail)
const START_HOUR = 6
const END_HOUR = 22
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i)

export function DayView({ date, sessions, conflicts, onSessionClick, onEmptySlotClick }) {
  const dayKey = new Date(date).toDateString()
  const daySessions = useMemo(() => {
    return sessions
      .filter((s) => new Date(s.scheduledAt).toDateString() === dayKey)
      .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
  }, [sessions, dayKey])

  const conflictingIds = useMemo(() => {
    const set = new Set()
    for (const c of conflicts || []) {
      set.add(c.sessionA.id)
      set.add(c.sessionB.id)
    }
    return set
  }, [conflicts])

  return (
    <div>
      {/* Header dính: vùng này cuộn trong `ScrollRegion`, không có nó thì cuộn
          xuống 10 giờ sẽ mất luôn ngày đang xem. */}
      <div className="sticky top-0 z-20 border-b border-slate-900/[0.06] bg-white/85 p-3 backdrop-blur-xl">
        <h3 className="text-[17px] font-semibold tracking-[-0.01em] text-slate-900">
          {formatVietnamese(date)}
        </h3>
        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
          {daySessions.length} buổi trong ngày
        </p>
      </div>

      <div className="grid grid-cols-[80px_1fr]">
        {/* Hour labels */}
        <div>
          {HOURS.map((h) => (
            <div
              key={h}
              className="flex items-start justify-end px-2 pt-1 text-[11px] text-slate-500 tabular-nums"
              style={{ height: `${HOUR_HEIGHT}px` }}
            >
              {String(h).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {/* Day column */}
        <div className="relative border-l border-slate-900/[0.06]">
          {HOURS.map((h) => (
            <TimeSlot key={h} day={date} hour={h} onEmptySlotClick={onEmptySlotClick} />
          ))}
          {daySessions.map((s) => {
            const start = new Date(s.scheduledAt)
            const startHour = getHour(start) + getMinute(start) / 60
            const duration = s.duration || 60
            const top = (startHour - START_HOUR) * HOUR_HEIGHT
            const height = (duration / 60) * HOUR_HEIGHT
            return (
              <DraggableSession
                key={s.id}
                session={s}
                isConflicting={conflictingIds.has(s.id)}
                onClick={() => onSessionClick?.(s)}
                style={{ top: `${top}px`, height: `${Math.max(height, 40)}px` }}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * Ô trống trên timeline — bấm để tạo buổi hẹn mới ở giờ đó.
 *
 * Ô này cũng là droppable target cho drag-to-move, nên phải bỏ qua click khi
 * đang có drag (`active`) — nếu không, thả card xong sẽ mở nhầm form tạo.
 */
function TimeSlot({ day, hour, onEmptySlotClick }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `slot-${day.toDateString()}-${hour}`,
    data: { day, hour },
  })
  const { active } = useDndContext()

  const handleClick = () => {
    if (active) return
    onEmptySlotClick?.(day, hour)
  }

  const handleKeyDown = (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    if (active) return
    onEmptySlotClick?.(day, hour)
  }

  return (
    <div
      ref={setNodeRef}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={`Tạo buổi hẹn lúc ${String(hour).padStart(2, '0')}:00`}
      className={cn(
        'border-t border-slate-900/[0.06] transition-colors',
        isOver && 'bg-brand-600/[0.08]',
        onEmptySlotClick && 'cursor-pointer hover:bg-brand-600/[0.04]',
      )}
      style={{ height: `${HOUR_HEIGHT}px` }}
    />
  )
}

function DraggableSession({ session, isConflicting, onClick, style }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: session.id,
    data: { session },
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      data-calendar-event
      className={cn('absolute inset-x-1 z-10', isDragging && 'opacity-50')}
    >
      <SessionEvent
        session={session}
        variant="compact"
        className="h-full"
        isConflicting={isConflicting}
        isDragging={isDragging}
        onClick={(e) => {
          e.stopPropagation()
          onClick()
        }}
      />
    </div>
  )
}
