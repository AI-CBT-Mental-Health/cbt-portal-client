import { useMemo } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'

import { KIND_LABEL, submitted, toCalendarEvent } from '../domain/assignmentSchedule'

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui'
import {
  addDays,
  addMonths,
  addWeeks,
  formatISODate,
  formatMonthRange,
  formatVietnamese,
  formatWeekRange,
} from '@/features/schedule/domain/calendarUtils'
import { visibleSessions } from '@/features/schedule/domain/visibleSessions'
import { DateNavigator } from '@/features/schedule/ui/DateNavigator'
import { DayView } from '@/features/schedule/ui/DayView'
import { ListView } from '@/features/schedule/ui/ListView'
import { MonthView } from '@/features/schedule/ui/MonthView'
import { ScrollRegion } from '@/features/schedule/ui/ScrollRegion'
import { WeekView } from '@/features/schedule/ui/WeekView'

const VIEWS = ['month', 'week', 'day', 'list']
const FILTERS = ['all', 'pending', 'submitted']

/**
 * @file AssignmentCalendar — lịch bài tập của người bệnh.
 *
 * Dùng **cùng bộ lịch với trang lịch hẹn của tham vấn viên** (`DateNavigator`,
 * `MonthView`, `WeekView`, `DayView`, `ListView` trong `ScrollRegion`) thay vì
 * tự dựng khung riêng: cùng mốc thời gian, cùng cách chia khoảng, cùng kiểu
 * khối sự kiện — hai vai nhìn lịch giống nhau.
 *
 * Mọi bài được giao đều nằm trên lịch:
 *  - bài **có hạn nộp** ở ngày hạn (23:59 giờ Việt Nam),
 *  - bài **không có hạn** ở ngày tham vấn viên giao (`createdAt`).
 *
 * Các view chỉ đọc (`readOnly`): bấm một bài mở trang làm bài riêng
 * `/client/assignments/:id/work`, không kéo-thả đổi hạn và không nhúng
 * worksheet vào lịch.
 */
export function AssignmentCalendar({ assignments = [] }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()

  /**
   * Chế độ xem, ngày đang xem và bộ lọc nằm trong URL (`cview`, `date`,
   * `cfilter`): bấm một bài rồi quay lại phải trả về đúng lịch đang xem, đúng
   * ngày, đúng bộ lọc — không phải tháng hiện tại mặc định.
   */
  const view = VIEWS.includes(params.get('cview')) ? params.get('cview') : 'month'
  const filter = FILTERS.includes(params.get('cfilter')) ? params.get('cfilter') : 'all'
  const date = useMemo(() => {
    const raw = params.get('date')
    if (!raw) return new Date()
    // Ghim 12:00 để mốc ngày không trượt qua múi giờ khi parse `YYYY-MM-DD`.
    const parsed = new Date(`${raw}T12:00:00`)
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed
  }, [params])

  const update = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(patch)) {
          if (value == null || value === '') next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )

  const setView = (next) => update({ cview: next === 'month' ? null : next })
  const setFilter = (next) => update({ cfilter: next === 'all' ? null : next })
  const setDate = (next) => update({ date: formatISODate(next) })

  const filtered = assignments.filter(
    (item) => filter === 'all' || (filter === 'submitted' ? submitted(item) : !submitted(item)),
  )
  const events = filtered.map(toCalendarEvent)
  // Cùng phạm vi với lưới mà từng view vẽ — lệch một ngày là bài biến mất khỏi
  // lịch (bug "Tuần trống, Tháng có" đã gặp ở trang lịch hẹn).
  const visible = visibleSessions(events, date, view)

  const open = (item) => {
    // Trả về đúng lịch đang xem (chế độ, ngày, bộ lọc, tab) chứ không về list
    // mặc định — `from` là URL của trang này tại thời điểm bấm.
    const from = `${location.pathname}${location.search}`
    navigate(
      `/client/assignments/${encodeURIComponent(item.id)}/work?from=${encodeURIComponent(from)}`,
    )
  }
  const goDay = (day) => {
    update({ date: formatISODate(day), cview: 'day' })
  }
  const move = (step) =>
    setDate(
      view === 'month'
        ? addMonths(date, step)
        : view === 'week'
          ? addWeeks(date, step)
          : addDays(date, step),
    )

  const rangeLabel =
    view === 'month'
      ? formatMonthRange(date)
      : view === 'week'
        ? formatWeekRange(date)
        : view === 'day'
          ? formatVietnamese(date)
          : `${visible.length} bài trong khoảng thời gian`

  return (
    <section aria-label="Lịch bài tập" className="space-y-3">
      {/* Thanh trên: một dòng tóm tắt + bộ lọc, rồi tới tiêu đề khoảng thời
          gian cỡ lớn và toolbar — bố cục y hệt trang lịch hẹn của tham vấn
          viên để hai vai thấy cùng một "ngôn ngữ lịch". */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          {assignments.filter(submitted).length}/{assignments.length} bài đã nộp · Bài có hạn nằm ở
          ngày hạn (23:59 giờ Việt Nam), bài không có hạn nằm ở ngày giao.
        </p>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger aria-label="Trạng thái bài tập" className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả bài tập</SelectItem>
            <SelectItem value="pending">Chưa nộp</SelectItem>
            <SelectItem value="submitted">Đã nộp / đã chấm</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900 tabular-nums">
        {rangeLabel}
      </h2>
      <DateNavigator
        view={view}
        onViewChange={setView}
        onPrev={() => move(-1)}
        onNext={() => move(1)}
        onToday={() => setDate(new Date())}
      />

      {view === 'month' && (
        <ScrollRegion
          maxHeight="max-h-[calc(100vh-19rem)]"
          ariaLabel="Lịch bài tập theo tháng"
          className="cbt-surface"
        >
          <MonthView
            date={date}
            readOnly
            itemLabel="bài tập"
            sessions={visible}
            onSessionClick={open}
            onDayClick={goDay}
            onEmptySlotClick={goDay}
          />
        </ScrollRegion>
      )}
      {view === 'week' && (
        <ScrollRegion
          maxHeight="max-h-[calc(100vh-19rem)]"
          ariaLabel="Lịch bài tập theo tuần"
          className="cbt-surface"
          hideScrollbar={false}
          scrollToEventsKey={`week-${date.toDateString()}-${visible.map((e) => `${e.id}:${e.scheduledAt}`).join(',')}`}
        >
          <WeekView
            date={date}
            readOnly
            sessions={visible}
            onSessionClick={open}
            onEmptySlotClick={goDay}
          />
        </ScrollRegion>
      )}
      {view === 'day' && (
        <ScrollRegion
          maxHeight="max-h-[calc(100vh-19rem)]"
          ariaLabel="Lịch bài tập theo ngày"
          className="cbt-surface"
          hideScrollbar={false}
          scrollToEventsKey={`day-${date.toDateString()}-${visible.map((e) => `${e.id}:${e.scheduledAt}`).join(',')}`}
        >
          <DayView
            date={date}
            readOnly
            itemLabel="bài tập"
            sessions={visible}
            onSessionClick={open}
            onEmptySlotClick={goDay}
          />
        </ScrollRegion>
      )}
      {view === 'list' && (
        <ScrollRegion maxHeight="max-h-[calc(100vh-19rem)]" ariaLabel="Danh sách bài tập">
          <ListView
            sessions={visible}
            itemLabel="bài"
            emptyMessage="Chưa có bài tập nào khớp bộ lọc trong khoảng này."
            onSessionClick={open}
          />
        </ScrollRegion>
      )}

      <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {[
          { kind: 'due', dot: 'bg-amber-500', text: `${KIND_LABEL.due}: ngày hết hạn nộp` },
          {
            kind: 'assigned',
            dot: 'bg-emerald-500',
            text: `${KIND_LABEL.assigned}: ngày giao bài`,
          },
        ].map(({ kind, dot, text }) => (
          <span key={kind} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className={`size-2 rounded-full ${dot}`} />
            {text}
          </span>
        ))}
      </p>

      {!assignments.length && <p>Chưa có bài tập được giao.</p>}
    </section>
  )
}
