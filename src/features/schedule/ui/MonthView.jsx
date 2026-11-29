/**
 * @file MonthView — 7×6 grid hiển thị từng ngày với tối đa 3 events, "+N more" link.
 */

import { useDraggable } from '@dnd-kit/core'
import { useMemo } from 'react'

import { SessionEvent } from './SessionEvent'

import { Button } from '@/components/ui/button'
import {
  monthGrid,
  isSameDay,
  isSameMonth,
  formatTime,
} from '@/features/schedule/domain/calendarUtils'
import { cn } from '@/lib/utils'

const MAX_VISIBLE = 3

const DAYS_VN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function MonthView({
  date,
  sessions,
  conflicts,
  onSessionClick,
  onDayClick,
  onEmptySlotClick,
  readOnly = false,
  itemLabel = 'buổi hẹn',
}) {
  const days = useMemo(() => monthGrid(date), [date])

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
    <div>
      {/* Day headers — `sticky` vì vùng này cuộn trong `ScrollRegion`. */}
      <div className="sticky top-0 z-20 grid grid-cols-7 border-b border-slate-900/[0.06] bg-white/85 backdrop-blur-xl">
        {DAYS_VN.map((d) => (
          <div key={d} className="p-2 text-center text-[11px] font-medium text-slate-500">
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 grid-rows-6">
        {days.map((day) => {
          const key = day.toDateString()
          const daySessions = (sessionsByDay.get(key) || []).sort(
            (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
          )
          const visible = daySessions.slice(0, MAX_VISIBLE)
          const hidden = daySessions.length - visible.length
          const isToday = isSameDay(day, new Date())
          const inMonth = isSameMonth(day, date)
          return (
            <div
              key={key}
              className={cn(
                'min-h-24 border-b border-r border-slate-900/[0.06] p-1 [&:nth-child(7n)]:border-r-0',
                !inMonth && 'bg-slate-900/[0.02]',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500',
              )}
              onClick={() => onEmptySlotClick?.(day)}
              // Ô ngày là vùng bấm thật nên phải bàn phím tới được: role button +
              // tabIndex + Enter/Space. Trước đây chỉ bấm chuột được nên
              // người dùng bàn phím không mở được ngày nào.
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onEmptySlotClick?.(day)
                }
              }}
              aria-label={`Ngày ${day.getDate()}/${day.getMonth() + 1}, ${daySessions.length} ${itemLabel}`}
            >
              <div
                className={cn(
                  'mb-1 flex h-6 w-6 items-center justify-center rounded-full text-[13px] font-medium tabular-nums',
                  isToday && 'bg-brand-600 font-semibold text-white',
                  !isToday && inMonth && 'text-slate-800',
                  !inMonth && 'text-slate-400',
                )}
                aria-current={isToday ? 'date' : undefined}
              >
                {day.getDate()}
              </div>
              <div className="space-y-0.5">
                {visible.map((s) =>
                  readOnly ? (
                    <SessionEvent
                      key={s.id}
                      session={s}
                      variant="compact"
                      onClick={(event) => {
                        event.stopPropagation()
                        onSessionClick?.(s)
                      }}
                    />
                  ) : (
                    <DraggableSession
                      key={s.id}
                      session={s}
                      isConflicting={conflictingIds.has(s.id)}
                      onClick={(e) => {
                        e.stopPropagation()
                        onSessionClick?.(s)
                      }}
                    />
                  ),
                )}
                {hidden > 0 && (
                  <Button
                    variant="ghost"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDayClick?.(day)
                    }}
                    className="h-auto w-full justify-start rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-brand-700 hover:bg-brand-600/[0.08]"
                  >
                    +{hidden} {itemLabel} nữa
                  </Button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function DraggableSession({ session, isConflicting, onClick }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: session.id,
    data: { session },
  })

  return (
    <div ref={setNodeRef} {...listeners} {...attributes}>
      <SessionEvent
        session={session}
        variant="compact"
        isConflicting={isConflicting}
        isDragging={isDragging}
        onClick={onClick}
      />
    </div>
  )
}
