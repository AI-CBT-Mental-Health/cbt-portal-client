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
import { Download, Sparkles } from 'lucide-react'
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
import {
  Button,
  EditorialHero,
  EditorialSection,
  EditorialStat,
} from '@/components/ui'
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
  const [date, setDate] = useState(new Date('2026-10-12T00:00:00+07:00'))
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

  // Stats cho chrome
  const totalCount = allSessions.length
  const completedCount = allSessions.filter((s) => s.status === 'completed').length
  const scheduledCount = allSessions.filter((s) => s.status === 'scheduled').length
  const recurringCount = rulesData?.recurringRules?.length ?? 0

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-10">
        <EditorialHero
          eyebrow="Lịch học."
          title="Premium"
          em="Calendar"
          description="Đang tải lịch…"
        />
        <EditorialSection title="Đang tải" className="border-b-0" animationDelay={120}>
          <div className="h-96 animate-pulse rounded bg-slate-50" />
        </EditorialSection>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Lịch học."
        title="Premium"
        em="Calendar"
        description="Quản lý buổi học với Month/Week/Day view, kéo thả reschedule, click-to-edit và ICS export."
        cta={{ label: 'Hôm nay', href: '/therapist/dashboard' }}
      />

      {/* Stats — 4 EditorialStat */}
      <section
        className="ed-rise grid gap-8 sm:grid-cols-2 lg:grid-cols-4"
        style={{ animationDelay: '120ms' }}
      >
        <EditorialStat value={totalCount} caption="Buổi tổng" />
        <EditorialStat value={completedCount} caption="Hoàn thành" severity="mild" />
        <EditorialStat value={scheduledCount} caption="Sắp tới" severity="moderate" />
        <EditorialStat
          value={recurringCount}
          caption="Recurring rules"
        />
      </section>

      {/* Toolbar — DateNavigator + Export */}
      <EditorialSection
        eyebrow="Điều hướng."
        title={getLabel()}
        meta={
          <div className="flex items-center gap-3">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
              {visibleConflicts.length > 0
                ? `⚠ ${visibleConflicts.length} xung đột`
                : 'Không có xung đột'}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportIcs}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" /> Export ICS
            </Button>
          </div>
        }
        animationDelay={200}
      >
        <div className="pt-2">
          <DateNavigator
            label={getLabel()}
            view={view}
            onPrev={handlePrev}
            onNext={handleNext}
            onToday={handleToday}
            onViewChange={setView}
          />
        </div>
      </EditorialSection>

      {/* Conflict warning — modal pattern giữ nguyên */}
      {visibleConflicts.length > 0 && (
        <ConflictWarning
          conflicts={visibleConflicts}
          onDismiss={(i) => setDismissedConflicts((s) => new Set([...s, i]))}
        />
      )}

      {/* Calendar views — GIỮ NGUYÊN (functional grid UI)
          Xem docs/followups/audit-result-schedule-questionbank.md */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        {view === 'month' && (
          <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Lịch tháng">
            <MonthView
              date={date}
              sessions={visibleSessions}
              conflicts={visibleConflicts}
              onSessionClick={handleSessionClick}
            />
          </ScrollRegion>
        )}
        {view === 'week' && (
          <ScrollRegion maxHeight="max-h-[calc(100vh-21rem)]" ariaLabel="Lịch tuần">
            <WeekView
              date={date}
              sessions={visibleSessions}
              conflicts={visibleConflicts}
              onSessionClick={handleSessionClick}
            />
          </ScrollRegion>
        )}
        {view === 'day' && (
          <ScrollRegion maxHeight="max-h-[calc(100vh-22rem)]" ariaLabel="Lịch ngày">
            <DayView
              date={date}
              sessions={visibleSessions}
              conflicts={visibleConflicts}
              onSessionClick={handleSessionClick}
            />
          </ScrollRegion>
        )}
        {view === 'list' && (
          <ScrollRegion maxHeight="max-h-[calc(100vh-20rem)]" ariaLabel="Danh sách buổi học">
            <ListView
              sessions={visibleSessions}
              conflicts={visibleConflicts}
              onSessionClick={handleSessionClick}
            />
          </ScrollRegion>
        )}
      </DndContext>

      {/* Modal — giữ nguyên (out of editorial scope) */}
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
