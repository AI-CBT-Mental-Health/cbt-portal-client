/**
 * @file MonthView — 7×6 grid hiển thị từng ngày với tối đa 3 events, "+N more" link.
 */

import { useDraggable } from '@dnd-kit/core'
import { useMemo } from 'react'

import { SessionEvent } from './SessionEvent'

import { monthGrid, isSameDay, isSameMonth, formatTime } from '@/features/schedule/domain/calendarUtils'
import { cn } from '@/lib/utils'


const MAX_VISIBLE = 3

const DAYS_VN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export function MonthView({ date, sessions, conflicts, onSessionClick, onDayClick }) {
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
      <div className="sticky top-0 z-20 grid grid-cols-7 border-b border-slate-200 bg-white">
        {DAYS_VN.map((d) => (
          <div key={d} className="border-r border-slate-200 p-2 text-center text-[10px] uppercase tracking-[0.14em] text-slate-500 last:border-r-0">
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
                'min-h-24 border-b border-r p-1 last:border-r-0',
                !inMonth && 'bg-gray-50/50',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500',
              )}
              onClick={() => onDayClick?.(day)}
              // Ô ngày là vùng bấm thật nên phải bàn phím tới được: role button +
              // tabIndex + Enter/Space. Trước đây chỉ bấm chuột được nên
              // người dùng bàn phím không mở được ngày nào.
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onDayClick?.(day)
                }
              }}
              aria-label={`Ngày ${day.getDate()}/${day.getMonth() + 1}, ${daySessions.length} buổi hẹn`}
            >
              <div
                className={cn(
                  'mb-1 flex h-6 w-6 items-center justify-center text-[13px] tabular-nums',
                  isToday && 'text-brand-700 underline decoration-2 decoration-brand-500 underline-offset-2',
                  !isToday && inMonth && 'text-slate-700',
                  !inMonth && 'text-slate-300',
                )}
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {day.getDate()}
              </div>
              <div className="space-y-0.5">
                {visible.map((s) => (
                  <DraggableSession
                    key={s.id}
                    session={s}
                    isConflicting={conflictingIds.has(s.id)}
                    onClick={(e) => {
                      e.stopPropagation()
                      onSessionClick?.(s)
                    }}
                  />
                ))}
                {hidden > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDayClick?.(day)
                    }}
                    className="block w-full rounded px-1 text-left text-[10px] text-brand-700 hover:bg-brand-50"
                  >
                    +{hidden} more
                  </button>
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