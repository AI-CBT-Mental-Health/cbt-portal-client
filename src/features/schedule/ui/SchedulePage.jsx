/**
 * @file SchedulePage — Premium Calendar UI với Month/Week/Day/List views
 * (editorial chrome; calendar grid giữ nguyên).
 *
 * Features:
 * - View switcher (Month/Week/Day/List)
 * - Date navigator (prev/next/today)
 * - Conflict detection banner
 * - Click-to-edit SessionDetailModal (sửa/xoá các buổi đã tạo)
 * - Drag-to-move (WeekView, DayView) via @dnd-kit
 * - ICS export
 *
 * Phase 11 (10/2026): tạo buổi mới đã được chuyển sang
 * `/therapist/clients` → `ClientDossierDrawer` để luôn gắn với 1 client cụ
 * thể. Trang này giờ chỉ quản lý (xem/sửa/kéo thả/xoá) các buổi đã có.
 *
 * EDITORIAL CHROME (follow-up Phase 4):
 *  - Hero cũ (cbt-section-heading) → EditorialHero serif 44px.
 *  - <Card> bao toolbar → EditorialSection ruler-line.
 *  - Stats badge inline (`<Badge variant="info">` ... </Badge>) → EditorialStat 4-up.
 *  - DateNavigator / MonthView / WeekView / DayView / ListView GIỮ NGUYÊN.
 *    Lý do: calendar grid là functional UI — cần cells + columns để render
 *    event block theo tọa độ thời gian. Pattern editorial (hairline + serif)
 *    không phù hợp grid layout. Xem `docs/followups/audit-result-schedule-questionbank.md`.
 *  - SessionDetailModal, ConflictWarning giữ nguyên (modal pattern).
 */

import { DndContext, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'

import { ConflictWarning } from './ConflictWarning'
import { DateNavigator } from './DateNavigator'
import { DayView } from './DayView'
import { ListView } from './ListView'
import { MonthView } from './MonthView'
import { ScrollRegion } from './ScrollRegion'
import { SessionDetailModal } from './SessionDetailModal'
import { WeekView } from './WeekView'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, EditorialHero, Skeleton } from '@/components/ui'
import {
  useDeleteSession,
  useRecurringRules,
  useScheduleSessions,
  useUpdateSession,
} from '@/features/schedule/data/useSchedule'
import {
  addDays,
  addMonths,
  addWeeks,
  formatMonthRange,
  formatWeekRange,
  formatVietnamese,
} from '@/features/schedule/domain/calendarUtils'
import { detectConflicts } from '@/features/schedule/domain/conflictDetector'
import { downloadIcs } from '@/features/schedule/domain/icsExporter'

export function SchedulePage() {
  const { sessions: allSessions, isLoading } = useScheduleSessions()
  const { data: rulesData } = useRecurringRules()
  const [view, setView] = useState('week')
  const [date, setDate] = useState(() => new Date())
  const [selectedSession, setSelectedSession] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [dismissedConflicts, setDismissedConflicts] = useState(new Set())

  // Sessions sống trong React Query cache nên tồn tại qua các lần chuyển trang
  // (bug P0: trước đây chỉ nằm trong useState nên tạo xong rời trang là mất).
  // Mọi mutation đều `invalidateQueries(['schedule','sessions'])` nên danh sách
  // tự đồng bộ sau khi sửa / xoá.
  const { mutate: updateSession } = useUpdateSession()
  const { mutate: deleteSession } = useDeleteSession()
  const push = useToastStore((s) => s.push)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const conflicts = useMemo(() => detectConflicts(allSessions), [allSessions])
  const visibleConflicts = conflicts.filter((_, i) => !dismissedConflicts.has(i))

  // Filter sessions to current view range
  const visibleSessions = useMemo(() => {
    let start, end
    if (view === 'month') {
      start = addDays(date, -7)
      end = addDays(date, 42)
    } else if (view === 'week') {
      start = addDays(date, -1)
      end = addDays(date, 8)
    } else if (view === 'day') {
      start = addDays(date, -1)
      end = addDays(date, 2)
    } else {
      start = addDays(date, -30)
      end = addDays(date, 90)
    }
    return allSessions.filter((s) => {
      const sd = new Date(s.scheduledAt)
      return sd >= start && sd <= end
    })
  }, [allSessions, date, view])

  // Navigation handlers
  const handlePrev = () => {
    if (view === 'month') setDate(addMonths(date, -1))
    else if (view === 'week') setDate(addWeeks(date, -1))
    else if (view === 'day') setDate(addDays(date, -1))
  }

  const handleNext = () => {
    if (view === 'month') setDate(addMonths(date, 1))
    else if (view === 'week') setDate(addWeeks(date, 1))
    else if (view === 'day') setDate(addDays(date, 1))
  }

  const handleToday = () => setDate(new Date())

  // Session click → open modal (chế độ đọc, bấm "Chỉnh sửa" mới vào form).
  const handleSessionClick = (session) => {
    setSelectedSession(session)
    setModalOpen(true)
  }

  /**
   * Lưu buổi hẹn (chỉnh sửa — tạo mới đã chuyển sang ClientDossierDrawer).
   * Trả Promise để modal chỉ chuyển về chế độ đọc khi ghi thành công.
   */
  const handleSave = (patch) =>
    new Promise((resolve, reject) => {
      const title = patch.title || 'buổi học'
      const onSuccess = (result) => {
        push('success', `Đã cập nhật: ${title}`)
        const saved = Array.isArray(result) ? result[0] : result
        setSelectedSession((prev) => ({ ...prev, ...(saved || patch) }))
        resolve(result)
      }
      const onError = (err) => {
        push('danger', err?.message || `Không lưu được "${title}".`)
        reject(err)
      }

      updateSession(patch, { onSuccess, onError })
    })

  const handleDelete = (id) =>
    new Promise((resolve, reject) => {
      deleteSession(
        { id },
        {
          onSuccess: () => {
            push('info', 'Đã xoá buổi học khỏi lịch.')
            resolve()
          },
          onError: (err) => {
            push('danger', err?.message || 'Không xoá được buổi học.')
            reject(err)
          },
        },
      )
    })

  // Drag end — update scheduledAt
  const handleDragEnd = (event) => {
    const { active, over } = event
    if (!over) return

    const sessionId = active.id
    const session = allSessions.find((s) => s.id === sessionId)
    if (!session) return

    const overData = over.data?.current
    if (!overData?.day || overData?.hour == null) return

    const newDate = new Date(session.scheduledAt)
    newDate.setFullYear(overData.day.getFullYear(), overData.day.getMonth(), overData.day.getDate())
    newDate.setHours(overData.hour, newDate.getMinutes(), 0, 0)

    updateSession(
      { id: sessionId, scheduledAt: newDate.toISOString() },
      { onError: (err) => push('danger', err?.message || 'Không dời được buổi học.') },
    )
  }

  const handleExportIcs = () => {
    downloadIcs(allSessions, 'cbt-schedule.ics', { calName: 'Lịch CBT' })
  }

  // Header label
  const getLabel = () => {
    if (view === 'month') return formatMonthRange(date)
    if (view === 'week') return formatWeekRange(date)
    if (view === 'day') return formatVietnamese(date)
    return `${visibleSessions.length} buổi trong khoảng thời gian`
  }

  // Summary line under the title (replaces the old 4-up stat row).
  const scheduledCount = allSessions.filter((s) => s.status === 'scheduled').length
  const completedCount = allSessions.filter((s) => s.status === 'completed').length
  const recurringCount = rulesData?.recurringRules?.length ?? 0
  const summary = [
    `${scheduledCount} sắp tới`,
    `${completedCount} đã hoàn thành`,
    recurringCount > 0 ? `${recurringCount} lịch lặp` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  const title = (
    <EditorialHero
      className="max-w-none"
      title="Lịch hẹn"
      description={isLoading ? 'Đang tải lịch…' : summary}
      actions={
        <Button variant="tinted" size="sm" onClick={handleExportIcs} disabled={isLoading}>
          <Download aria-hidden="true" /> Xuất ICS
        </Button>
      }
    />
  )

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        {title}
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    )
  }

  const gridClass = 'cbt-surface overflow-hidden'

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {title}

      {visibleConflicts.length > 0 && (
        <ConflictWarning
          conflicts={visibleConflicts}
          onDismiss={(i) => setDismissedConflicts((s) => new Set([...s, i]))}
        />
      )}

      {/* The calendar is the protagonist: range label as a large title, one
          toolbar, then the grid on a single surface. */}
      <section className="ed-rise space-y-3" aria-label="Lịch">
        <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 tabular-nums">
          {getLabel()}
        </h2>
        <DateNavigator
          view={view}
          onPrev={handlePrev}
          onNext={handleNext}
          onToday={handleToday}
          onViewChange={setView}
        />

        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          {view === 'month' && (
            <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Lịch tháng" className={gridClass}>
              <MonthView
                date={date}
                sessions={visibleSessions}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
              />
            </ScrollRegion>
          )}
          {view === 'week' && (
            <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Lịch tuần" className={gridClass}>
              <WeekView
                date={date}
                sessions={visibleSessions}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
              />
            </ScrollRegion>
          )}
          {view === 'day' && (
            <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Lịch ngày" className={gridClass}>
              <DayView
                date={date}
                sessions={visibleSessions}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
              />
            </ScrollRegion>
          )}
          {view === 'list' && (
            <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Danh sách buổi học">
              <ListView
                sessions={visibleSessions}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
              />
            </ScrollRegion>
          )}
        </DndContext>
      </section>

      <SessionDetailModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        session={selectedSession}
        allSessions={allSessions}
        onSave={handleSave}
        onDelete={handleDelete}
        isCreating={false}
      />
    </div>
  )
}