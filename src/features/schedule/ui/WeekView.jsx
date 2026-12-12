/**
 * @file WeekView — 7 cột × time grid (6AM-22PM).
 * - Drag-to-move: kéo card → cập nhật scheduledAt
 * - Drag-to-resize: kéo edge dưới → cập nhật duration
 * - Click-to-edit: click card → mở SessionDetailModal
 * - Click-to-create: click ô TRỐNG → mở form tạo buổi hẹn ở giờ đó
 */

import { useDraggable, useDroppable, useDndContext } from '@dnd-kit/core'
import { useMemo } from 'react'

import { SessionEvent } from './SessionEvent'

import { isSameDay, getHour, getMinute, weekDays } from '@/features/schedule/domain/calendarUtils'
import { cn } from '@/lib/utils'

const HOUR_HEIGHT = 60 // px per hour
const START_HOUR = 6 // 6 AM
const END_HOUR = 22 // 10 PM
const HOURS = Array.from({ length: END_HOUR - START_HOUR + 1 }, (_, i) => START_HOUR + i)
const DAYS_VN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function WeekView({
  date,
  sessions,
  conflicts,
  onSessionClick,
  onEmptySlotClick,
  readOnly = false,
  emptySlotAriaLabel,
}) {
  const days = useMemo(() => weekDays(date), [date])

  const sessionsByDay = useMemo(() => {
    const map = new Map()
    for (const s of sessions) {
      const key = new Date(s.scheduledAt).toDateString()
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(s)
    }
    return map
  }, [sessions])

  const conflictingIds = useMemo(() => {
    const set = new Set()
    for (const c of conflicts || []) {
      set.add(c.sessionA.id)
      set.add(c.sessionB.id)
    }
    return set
  }, [conflicts])

  return (
    <div className="min-w-[764px]">
      {/* Day headers — `sticky` vì vùng này nằm trong `ScrollRegion`: không có nó
          thì cuộn xuống giữa tuần sẽ không biết cột nào là thứ tư. */}
      <div className="sticky top-0 z-20 grid grid-cols-[64px_repeat(7,1fr)] border-b border-slate-900/[0.06] bg-white/85 backdrop-blur-xl">
        <div className="p-2" />
        {days.map((day) => {
          const isToday = isSameDay(day, new Date())
          return (
            <div key={day.toISOString()} className="p-2 text-center">
              <div
                className={cn(
                  'text-[11px] font-medium',
                  isToday ? 'text-brand-700' : 'text-slate-500',
                )}
              >
                {DAYS_VN[day.getDay() === 0 ? 6 : day.getDay() - 1]}
              </div>
              <div
                className={cn(
                  'mx-auto mt-0.5 flex h-8 w-8 items-center justify-center rounded-full text-[17px] font-semibold tabular-nums',
                  isToday ? 'bg-brand-600 text-white' : 'text-slate-800',
                )}
                aria-current={isToday ? 'date' : undefined}
              >
                {day.getDate()}
              </div>
            </div>
          )
        })}
      </div>

      {/* Time grid */}
      <div className="grid grid-cols-[64px_repeat(7,1fr)]">
        {/* Hour labels column */}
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

        {/* Day columns */}
        {days.map((day) => {
          const daySessions = sessionsByDay.get(day.toDateString()) || []
          return (
            <DayColumn
              key={day.toISOString()}
              day={day}
              sessions={daySessions}
              readOnly={readOnly}
              conflictingIds={conflictingIds}
              onSessionClick={onSessionClick}
              onEmptySlotClick={onEmptySlotClick}
              emptySlotAriaLabel={emptySlotAriaLabel}
            />
          )
        })}
      </div>
    </div>
  )
}

function DayColumn({
  day,
  sessions,
  conflictingIds,
  onSessionClick,
  onEmptySlotClick,
  readOnly,
  emptySlotAriaLabel,
}) {
  const maxTop = (END_HOUR - START_HOUR) * HOUR_HEIGHT
  return (
    <div className="relative border-l border-slate-900/[0.06]">
      {HOURS.map((h) => (
        <TimeSlot
          key={h}
          day={day}
          hour={h}
          readOnly={readOnly}
          onEmptySlotClick={onEmptySlotClick}
          emptySlotAriaLabel={emptySlotAriaLabel}
        />
      ))}
      {/* Render positioned events */}
      {sessions.map((s) => {
        const start = new Date(s.scheduledAt)
        const startHour = getHour(start) + getMinute(start) / 60
        const duration = s.duration || 60
        const top = (startHour - START_HOUR) * HOUR_HEIGHT
        const height = (duration / 60) * HOUR_HEIGHT
        // Lịch hẹn của tham vấn viên chỉ vẽ trong khung 06:00–22:00. Lịch bài
        // tập thì khác: hạn nộp là 23:59 — ngoài khung — nên ghim vào ô cuối
        // thay vì bỏ bài khỏi lịch.
        if (!readOnly && (top < 0 || top > maxTop)) return null
        const boundedTop = Math.min(Math.max(top, 0), maxTop - 36)
        const style = { top: `${boundedTop}px`, height: `${Math.max(height, 24)}px` }
        if (readOnly) {
          return (
            <div
              key={s.id}
              style={style}
              data-calendar-event
              className="absolute inset-x-0.5 z-10"
            >
              <SessionEvent
                session={s}
                variant="compact"
                className="h-full"
                isConflicting={conflictingIds.has(s.id)}
                onClick={(e) => {
                  e.stopPropagation()
                  onSessionClick?.(s)
                }}
              />
            </div>
          )
        }
        return (
          <DraggableSession
            key={s.id}
            session={s}
            isConflicting={conflictingIds.has(s.id)}
            onClick={() => onSessionClick?.(s)}
            style={style}
          />
        )
      })}
    </div>
  )
}

/**
 * Ô trống trên lịch — bấm để tạo buổi hẹn mới ở giờ đó.
 *
 * VỚI DRAG-TO-MOVE: ô này cũng là droppable target (kéo card tới đây để đổi
 * giờ). Nếu bấm cũng mở form tạo thì sau khi thả card, sự kiện `click` do
 * trình duyệt sinh ra có thể mở nhầm form tạo. Vì vậy chỉ mở form khi
 * KHÔNG có drag nào đang diễn ra (`useDndContext().active` rỗng).
 */
function TimeSlot({ day, hour, onEmptySlotClick, readOnly = false, emptySlotAriaLabel }) {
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

  // Lịch chỉ xem (bài tập của người bệnh) không có thao tác tạo buổi hẹn, nên
  // ô trống là khoảng lặng: không role button, không nhãn "Tạo buổi hẹn".
  if (readOnly) {
    return (
      <div
        aria-hidden="true"
        className="border-t border-slate-900/[0.06]"
        style={{ height: `${HOUR_HEIGHT}px` }}
      />
    )
  }

  return (
    <div
      ref={setNodeRef}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      role="button"
      tabIndex={0}
      aria-label={
        emptySlotAriaLabel?.(day, hour) ??
        `Tạo buổi hẹn lúc ${String(hour).padStart(2, '0')}:00`
      }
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
      className={cn('absolute inset-x-0.5 z-10', isDragging && 'opacity-50')}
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
