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
import { useSearchParams } from 'react-router-dom'

import { ConflictWarning } from './ConflictWarning'
import { DateNavigator } from './DateNavigator'
import { DayView } from './DayView'
import { ListView } from './ListView'
import { MonthView } from './MonthView'
import { ScheduleAssistant } from './ScheduleAssistant'
import { ScrollRegion } from './ScrollRegion'
import { SessionDetailModal } from './SessionDetailModal'
import { WeekView } from './WeekView'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, EditorialHero, Skeleton } from '@/components/ui'
import {
  useCreateSession,
  useDeleteSession,
  useRecurringRules,
  useScheduleSessions,
  useSession,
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
import { viewRange, visibleSessions } from '@/features/schedule/domain/visibleSessions'
import { getCurrentUser } from '@/stores/authStore'

/** Giờ mặc định khi bấm 1 ngày ở view Tháng (ô tháng không có khung giờ). */
const DEFAULT_CREATE_HOUR = 9
/** Thời lượng buổi họp mặc định — khớp default của BE. */
const DEFAULT_DURATION_MIN = 50

export function SchedulePage() {
  const [context, setContext] = useSearchParams()
  const view = ['month', 'week', 'day', 'list'].includes(context.get('view'))
    ? context.get('view')
    : 'week'
  const requestedDate = context.get('date')
  const date = useMemo(() => {
    const parsed = requestedDate ? new Date(`${requestedDate}T12:00:00`) : new Date()
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed
  }, [requestedDate])
  const navigateCalendar = (nextDate, nextView = view) => {
    const params = new URLSearchParams(context)
    params.set(
      'date',
      `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`,
    )
    params.set('view', nextView)
    params.delete('sessionId')
    setContext(params)
  }
  const setDate = (value) => navigateCalendar(value)
  const setView = (value) => navigateCalendar(date, value)
  const range = viewRange(date, view)
  const {
    sessions: allSessions,
    isLoading,
    isError,
  } = useScheduleSessions({
    from: range.start.toISOString(),
    to: new Date(range.end.getTime() - 1).toISOString(),
  })
  const { data: rulesData } = useRecurringRules()
  const [selectedSession, setSelectedSession] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const requestedSessionId = context.get('sessionId')
  const { data: requestedSession } = useSession(requestedSessionId)
  const linkedSession = requestedSessionId
    ? allSessions.find((session) => session.id === requestedSessionId) || requestedSession?.session
    : null
  const [dismissedConflicts, setDismissedConflicts] = useState(new Set())
  // Draft của buổi hẹn đang soạn (tạo từ ô trống trên lịch). Tách khỏi
  // `selectedSession` vì 2 trạng thái khác nhau: 1 cái là buổi CÓ SẴN (sửa/xem),
  // 1 cái là buổi MỚI (chưa có id).
  const [createDraft, setCreateDraft] = useState(null)

  // Sessions sống trong React Query cache nên tồn tại qua các lần chuyển trang
  // (bug P0: trước đây chỉ nằm trong useState nên tạo xong rời trang là mất).
  // Mọi mutation đều `invalidateQueries(['schedule','sessions'])` nên danh sách
  // tự đồng bộ sau khi sửa / xoá.
  const { mutate: updateSession } = useUpdateSession()
  const { mutate: deleteSession } = useDeleteSession()
  const { mutate: createSession } = useCreateSession()
  const push = useToastStore((s) => s.push)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const conflicts = useMemo(() => detectConflicts(allSessions), [allSessions])
  const visibleConflicts = conflicts.filter((_, i) => !dismissedConflicts.has(i))

  // Filter sessions to current view range.
  //
  // BUG đã sửa: trước đây mốc lọc lấy từ `date` (giữa tuần, giữ giờ hiện
  // tại) trong khi `WeekView` render theo tuần lịch bắt đầu từ THỨ HAI.
  // Hệ quả: 2 ngày đầu tuần không bao giờ vào filter, và buổi sáng của
  // ngày cuối tuần bị loại vì `start` giữ giờ hiện tại (vd 11/11 18:20 >
  // 11/11 09:00). View Tuần trống trong khi Tháng vẫn thấy dữ liệu.
  //
  // Nay phạm vi lọc nằm trong `domain/visibleSessions.js` (hàm thuần, test
  // được) và khớp đúng lưới mà từng view render.
  const visibleSessionList = useMemo(
    () => visibleSessions(allSessions, date, view),
    [allSessions, date, view],
  )

  // Navigation handlers
  const handlePrev = () => {
    if (view === 'month') setDate(addMonths(date, -1))
    else if (view === 'week') setDate(addWeeks(date, -1))
    else if (view === 'day') setDate(addDays(date, -1))
    else setDate(addMonths(date, -1))
  }

  const handleNext = () => {
    if (view === 'month') setDate(addMonths(date, 1))
    else if (view === 'week') setDate(addWeeks(date, 1))
    else if (view === 'day') setDate(addDays(date, 1))
    else setDate(addMonths(date, 1))
  }

  const handleToday = () => setDate(new Date())

  // Session click → open modal (chế độ đọc, bấm "Chỉnh sửa" mới vào form).
  const handleSessionClick = (session) => {
    setSelectedSession(session)
    setModalOpen(true)
  }

  /**
   * Bấm ô TRỐNG trên lịch → mở form tạo buổi hẹn mới ở giờ đó.
   *
   * VÌ SAO CẦN: trước đây `/therapist/schedule` KHÔNG có đường tạo nào — đường
   * duy nhất là `/therapist/clients` → drawer hồ sơ → "Tạo phiên điều trị". Người dùng
   * nhìn lịch thấy chỗ trống thì không có cách nào đặt lịch ngay tại đó.
   *
   * `counselorId` phải gắn từ đầu — `detectConflictsForSession` lọc
   * `s.counselorId === newSession.counselorId`, thiếu thì conflicts luôn `[]`
   * → tạo trùng lịch mà không có cảnh báo (đúng bug P0 đã gặp ở drawer).
   *
   * @param {Date} day - ngày bấm
   * @param {number} [hour] - giờ bấm (bỏ trống ở view Tháng → mặc định 09:00)
   */
  const handleEmptySlotClick = (day, hour = DEFAULT_CREATE_HOUR) => {
    const scheduledAt = new Date(day)
    scheduledAt.setHours(hour, 0, 0, 0)

    setCreateDraft({
      id: null,
      title: '',
      description: '',
      scheduledAt: scheduledAt.toISOString(),
      duration: DEFAULT_DURATION_MIN,
      // Hệ thống hiện chỉ hỗ trợ 1 hình thức: chat ẩn danh (xem `sessionTypes.js`).
      type: 'chat',
      status: 'scheduled',
      clientId: context.get('clientId') || null,
      courseId: context.get('courseId') || null,
      sessionNumber: context.get('sessionNumber') ? Number(context.get('sessionNumber')) : null,
      clientName: '',
      counselorId: getCurrentUser()?.id ?? null,
      notes: '',
    })
    setModalOpen(true)
  }

  /**
   * Lưu buổi hẹn MỚI. Trả Promise để modal chỉ đóng khi ghi thành công.
   */
  const handleCreate = (draft) =>
    new Promise((resolve, reject) => {
      createSession(
        { ...draft, id: undefined },
        {
          onSuccess: () => {
            push('success', 'Đã tạo phiên điều trị.')
            setCreateDraft(null)
            setModalOpen(false)
            resolve()
          },
          onError: (err) => {
            push('danger', err?.message || 'Không tạo được phiên điều trị.')
            reject(err)
          },
        },
      )
    })

  /**
   * Lưu buổi hẹn (chỉnh sửa — tạo mới đã chuyển sang ClientDossierDrawer).
   * Trả Promise để modal chỉ chuyển về chế độ đọc khi ghi thành công.
   */
  const handleSave = (patch) =>
    new Promise((resolve, reject) => {
      const title = patch.title || 'phiên điều trị'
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
            push('info', 'Đã xoá phiên điều trị khỏi lịch.')
            resolve()
          },
          onError: (err) => {
            push('danger', err?.message || 'Không xoá được phiên điều trị.')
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
      { onError: (err) => push('danger', err?.message || 'Không dời được phiên điều trị.') },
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
    return `${visibleSessionList.length} buổi trong khoảng thời gian`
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

  if (isError)
    return (
      <p role="alert" className="p-6 text-rose-700">
        Không tải được lịch hẹn. Vui lòng tải lại trang.
      </p>
    )

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
        {title}
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    )
  }

  const gridClass = 'cbt-surface'

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
      {title}

      {requestedSessionId && !allSessions.some((session) => session.id === requestedSessionId) && (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-amber-800">
          Không tìm thấy buổi hẹn trong khoảng ngày này hoặc bạn không có quyền xem.
        </p>
      )}
      <ScheduleAssistant
        onAccept={(draft) => {
          setCreateDraft({
            id: null,
            title: draft.title,
            scheduledAt: draft.scheduledAt,
            duration: draft.durationMin,
            clientId: draft.clientId,
            counselorId: getCurrentUser()?.id ?? null,
            type: 'chat',
            status: 'scheduled',
            courseId: null,
            sessionNumber: null,
            notes: '',
          })
          setModalOpen(true)
        }}
      />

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
            <ScrollRegion
              maxHeight="max-h-[calc(100vh-19rem)]"
              ariaLabel="Lịch tháng"
              className={gridClass}
            >
              <MonthView
                date={date}
                sessions={visibleSessionList}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
                onEmptySlotClick={handleEmptySlotClick}
              />
            </ScrollRegion>
          )}
          {view === 'week' && (
            <ScrollRegion
              maxHeight="max-h-[calc(100vh-19rem)]"
              ariaLabel="Lịch tuần"
              scrollToEventsKey={`week-${date.toDateString()}-${visibleSessionList.map((s) => `${s.id}:${s.scheduledAt}`).join(',')}`}
              hideScrollbar={false}
              className={gridClass}
            >
              <WeekView
                date={date}
                sessions={visibleSessionList}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
                onEmptySlotClick={handleEmptySlotClick}
              />
            </ScrollRegion>
          )}
          {view === 'day' && (
            <ScrollRegion
              maxHeight="max-h-[calc(100vh-19rem)]"
              ariaLabel="Lịch ngày"
              scrollToEventsKey={`day-${date.toDateString()}-${visibleSessionList.map((s) => `${s.id}:${s.scheduledAt}`).join(',')}`}
              hideScrollbar={false}
              className={gridClass}
            >
              <DayView
                date={date}
                sessions={visibleSessionList}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
                onEmptySlotClick={handleEmptySlotClick}
              />
            </ScrollRegion>
          )}
          {view === 'list' && (
            <ScrollRegion
              maxHeight="max-h-[calc(100vh-19rem)]"
              ariaLabel="Danh sách phiên điều trị"
            >
              <ListView
                sessions={visibleSessionList}
                conflicts={visibleConflicts}
                onSessionClick={handleSessionClick}
              />
            </ScrollRegion>
          )}
        </DndContext>
      </section>

      <SessionDetailModal
        open={modalOpen || !!linkedSession}
        onClose={() => {
          setModalOpen(false)
          setCreateDraft(null)
          if (requestedSessionId) {
            const params = new URLSearchParams(context)
            params.delete('sessionId')
            setContext(params, { replace: true })
          }
        }}
        session={createDraft ?? linkedSession ?? selectedSession}
        allSessions={allSessions}
        onSave={createDraft ? handleCreate : handleSave}
        onDelete={handleDelete}
        isCreating={!!createDraft}
      />
    </div>
  )
}
