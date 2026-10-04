/**
 * @file SchedulePage — Premium Calendar UI với Month/Week/Day/List views.
 *
 * Features:
 * - View switcher (Month/Week/Day/List)
 * - Date navigator (prev/next/today)
 * - Conflict detection banner
 * - Click-to-edit SessionDetailModal
 * - Drag-to-move (WeekView, DayView) via @dnd-kit
 * - ICS export
 * - Optimistic session updates
 */

import { useEffect, useMemo, useState } from 'react'
import { DndContext, PointerSensor, useSensor, useSensors, closestCenter } from '@dnd-kit/core'
import { Calendar, Download, Plus, Sparkles } from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { addDays, addMonths, addWeeks, formatMonthRange, formatWeekRange, formatVietnamese } from '@/features/schedule/domain/calendarUtils'
import { detectConflicts, getOverlapMinutes } from '@/features/schedule/domain/conflictDetector'
import { downloadIcs } from '@/features/schedule/domain/icsExporter'
import { useSchedule } from '@/features/schedule/data/useSchedule'
import { useScheduleStore } from '@/stores/scheduleStore'
import { useToastStore } from '@/app/providers/toastStore'

import { ConflictWarning } from './ConflictWarning'
import { DateNavigator } from './DateNavigator'
import { DayView } from './DayView'
import { ListView } from './ListView'
import { MonthView } from './MonthView'
import { ScrollRegion } from './ScrollRegion'
import { SessionDetailModal } from './SessionDetailModal'
import { WeekView } from './WeekView'

export function SchedulePage() {
  const { data, isLoading } = useSchedule()
  const [view, setView] = useState('week')
  const [date, setDate] = useState(new Date('2026-10-12T00:00:00+07:00'))
  const [selectedSession, setSelectedSession] = useState(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [dismissedConflicts, setDismissedConflicts] = useState(new Set())
  const [isCreating, setIsCreating] = useState(false)

  // Sessions sống trong store để tồn tại qua các lần chuyển trang
  // (bug P0: trước đây chỉ nằm trong useState nên tạo xong rời trang là mất).
  const sessions = useScheduleStore((s) => s.sessions)
  const createSession = useScheduleStore((s) => s.create)
  const updateSession = useScheduleStore((s) => s.update)
  const removeSession = useScheduleStore((s) => s.remove)
  const setSeed = useScheduleStore((s) => s.setSeed)
  const push = useToastStore((s) => s.push)

  // Nạp seed gốc từ query rồi hợp nhất overlay lưu trong localStorage.
  useEffect(() => {
    if (data?.sessions) setSeed(data)
  }, [data, setSeed])

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const conflicts = useMemo(() => detectConflicts(sessions), [sessions])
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
    return sessions.filter((s) => {
      const sd = new Date(s.scheduledAt)
      return sd >= start && sd <= end
    })
  }, [sessions, date, view])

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

  // Session click → open modal
  const handleSessionClick = (session) => {
    setIsCreating(false)
    setSelectedSession(session)
    setModalOpen(true)
  }

  /**
   * BUG P0: nút "Tạo buổi mới" trước đây không có onClick nên bấm không
   * phản hồi. Nay mở modal với 1 draft trắng, mặc định nhảy tới ngày đang xem.
   * Thêm toast vì modal mở lên ngay dưới thanh công cụ, người dùng dễ tưởng
   * nút chết nếu không có phản hồi rõ ràng.
   */
  const handleCreate = () => {
    // Đặt giờ 09:00 đúng ngày đang xem trên lịch.
    const start = new Date(date)
    start.setHours(9, 0, 0, 0)
    setIsCreating(true)
    setSelectedSession({
      id: `ses-new-${Date.now()}`,
      title: '',
      description: '',
      scheduledAt: start.toISOString(),
      duration: 50,
      type: 'video',
      status: 'scheduled',
      clientName: '',
      notes: '',
    })
    setModalOpen(true)
    push('info', 'Điền thông tin buổi học rồi bấm lưu.')
  }

  // Save → ghi vào store (đã bọc overlay localStorage nên tồn tại qua các trang).
  const handleSave = (patch) => {
    // BUG P0: `.map()` cũ chỉ update, nên buổi mới KHÔNG BAO GIỜ được thêm
    // vào danh sách dù đã bấm Lưu thành công.
    const exists = sessions.some((s) => s.id === patch.id)
    if (exists) {
      updateSession(patch.id, patch)
    } else {
      createSession(patch)
    }
    setSelectedSession({ ...selectedSession, ...patch })
    if (isCreating) {
      setIsCreating(false)
      setModalOpen(false)
    }
    push(
      'success',
      exists ? `Đã cập nhật: ${patch.title || 'buổi học'}` : `Đã tạo: ${patch.title || 'buổi học'}`,
    )
  }

  const handleDelete = (id) => {
    removeSession(id)
    push('info', 'Đã xoá buổi học khỏi lịch.')
  }

  // Drag end — update scheduledAt
  const handleDragEnd = (event) => {
    const { active, over } = event
    if (!over) return

    const sessionId = active.id
    const session = sessions.find((s) => s.id === sessionId)
    if (!session) return

    const overData = over.data?.current
    if (!overData?.day || overData?.hour == null) return

    const newDate = new Date(session.scheduledAt)
    newDate.setFullYear(overData.day.getFullYear(), overData.day.getMonth(), overData.day.getDate())
    newDate.setHours(overData.hour, newDate.getMinutes(), 0, 0)

    updateSession(sessionId, { scheduledAt: newDate.toISOString() })
  }

  const handleExportIcs = () => {
    downloadIcs(sessions, 'cbt-schedule.ics', { calName: 'Lịch CBT' })
  }

  // Header label
  const getLabel = () => {
    if (view === 'month') return formatMonthRange(date)
    if (view === 'week') return formatWeekRange(date)
    if (view === 'day') return formatVietnamese(date)
    return `${visibleSessions.length} buổi trong khoảng thời gian`
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          <div className="cbt-skeleton h-8 w-48" />
          <div className="cbt-skeleton h-96" />
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Lịch học</h6>
        <h4>Premium <em>Calendar</em></h4>
        <p>Quản lý buổi học với Month/Week/Day view, kéo thả reschedule, click-to-edit và ICS export.</p>
      </div>

      {/* Toolbar */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DateNavigator
              label={getLabel()}
              view={view}
              onPrev={handlePrev}
              onNext={handleNext}
              onToday={handleToday}
              onViewChange={setView}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={handleExportIcs}>
                <Download className="mr-1.5 h-4 w-4" /> Export ICS
              </Button>
              <Button variant="brand" onClick={handleCreate}>
                <Plus className="mr-1.5 h-4 w-4" /> Tạo buổi mới
              </Button>
            </div>
          </div>

          {/* Stats row */}
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge variant="info">
              <Calendar className="mr-1 h-3 w-3" />
              {sessions.length} buổi tổng
            </Badge>
            <Badge variant="success">
              {sessions.filter((s) => s.status === 'completed').length} hoàn thành
            </Badge>
            <Badge variant="warning">
              {sessions.filter((s) => s.status === 'scheduled').length} sắp tới
            </Badge>
            {data?.recurringRules && (
              <Badge variant="brand">
                <Sparkles className="mr-1 h-3 w-3" />
                {data.recurringRules.length} recurring rules
              </Badge>
            )}
            {visibleConflicts.length > 0 && (
              <Badge variant="danger">
                ⚠ {visibleConflicts.length} xung đột
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Conflict warning */}
      {visibleConflicts.length > 0 && (
        <ConflictWarning
          conflicts={visibleConflicts}
          onDismiss={(i) => setDismissedConflicts((s) => new Set([...s, i]))}
        />
      )}

      {/* Views
          BUG P0 đã sửa: lịch tuần/ngày cao ~1000-1400px nên trước đây kéo
          cả trang xuống sâu, mất toolbar và phải cuộn lên mỗi lần muốn bấm
          "Tạo buổi mới". Nay bọc trong `ScrollRegion` — chỉ vùng lịch cuộn,
          toolbar và thống kê luôn nằm trong tầm mắt. */}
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

      {/* Modal */}
      <SessionDetailModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        session={selectedSession}
        allSessions={sessions}
        onSave={handleSave}
        onDelete={handleDelete}
        isCreating={isCreating}
      />
    </div>
  )
}