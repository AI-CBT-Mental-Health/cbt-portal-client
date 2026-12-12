/**
 * @file ListView — danh sách sessions nhóm theo ngày.
 */

import { useMemo } from 'react'

import { SessionEvent } from './SessionEvent'

import { EditorialEmpty } from '@/components/ui/editorial/EditorialEmpty'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

export function ListView({
  sessions,
  conflicts,
  onSessionClick,
  itemLabel = 'buổi',
  emptyMessage = 'Chưa có phiên điều trị nào trong khoảng thời gian này.',
}) {
  const conflictingIds = useMemo(() => {
    const set = new Set()
    for (const c of conflicts || []) {
      set.add(c.sessionA.id)
      set.add(c.sessionB.id)
    }
    return set
  }, [conflicts])

  // Group by date
  const groups = useMemo(() => {
    const map = new Map()
    for (const s of sessions) {
      const key = new Date(s.scheduledAt).toDateString()
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(s)
    }
    return [...map.entries()]
      .map(([key, items]) => ({
        key,
        date: new Date(items[0].scheduledAt),
        items: items.sort(
          (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
        ),
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime())
  }, [sessions])

  if (groups.length === 0) {
    return <EditorialEmpty message={emptyMessage} />
  }

  return (
    <ScrollView
      label="Danh sách phiên theo ngày"
      items={groups}
      renderPage={(items) => (
        <div className="space-y-4">
          {items.map((group) => (
            <div key={group.key} className="space-y-2">
              <h4 className="text-[15px] font-semibold capitalize text-slate-900">
                {group.date.toLocaleDateString('vi-VN', {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
                <span className="ml-2 text-xs font-normal text-slate-500">
                  · {group.items.length} {itemLabel}
                </span>
              </h4>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((s) => (
                  <SessionEvent
                    key={s.id}
                    session={s}
                    variant="detailed"
                    isConflicting={conflictingIds.has(s.id)}
                    onClick={() => onSessionClick?.(s)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    />
  )
}
