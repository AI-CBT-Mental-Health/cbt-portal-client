import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Progress,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  UserAvatar,
} from '@/components/ui'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { formatDisplayIdentity } from '@/core/format/displayIdentity'
import { todayRange } from '@/shared/dateRange'
import { useGridColumns } from '@/shared/hooks/useGridColumns'

const PROGRAM_STATUS = {
  pending: 'Chờ xác nhận',
  active: 'Đang điều trị',
  completed: 'Đã hoàn thành',
  paused: 'Tạm dừng',
  dropped: 'Đã hủy',
    30|}
/** Tab mặc định của danh sách chương trình — khách hàng quan tâm lộ trình đang chạy. */
const DEFAULT_STATUS = 'active'
const APPOINTMENT_STATUS = {
  scheduled: 'Đã lên lịch',
  in_progress: 'Đang diễn ra',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
  'no-show': 'Vắng mặt',
}
const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })
    : 'Chưa đặt giờ'
function programAppointments(programs) {
  return programs.flatMap((p) =>
    (p.appointments || []).map((a) => ({
      ...a,
      courseId: p.curriculum.id,
      courseTitle: p.curriculum.title,
    })),
  )
}
function isUpcoming(a, now = Date.now()) {
  return (
    ['scheduled', 'in_progress'].includes(a.status) &&
    Date.parse(a.scheduledAt) + a.durationMin * 60000 > now
  )
}
function Filter({ label, value, onChange, options }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className="sm:w-52">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {Object.entries(options).map(([id, text]) => (
          <SelectItem key={id} value={id}>
            {text}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
export function CancellationInfo({ enrollment }) {
  if (!enrollment.cancelledAt) return null
  return (
    <div className="rounded-xl bg-amber-50 p-4 text-sm text-amber-950">
      <p className="font-semibold">Chương trình đã hủy · {dateLabel(enrollment.cancelledAt)}</p>
      <p className="mt-1 whitespace-pre-wrap break-words">Lý do: {enrollment.cancellationReason}</p>
      <p className="mt-1">
        Người hủy: {enrollment.cancelledByName || 'Khách hàng'}
        {enrollment.cancelledByUniqueCode ? ` · ${enrollment.cancelledByUniqueCode}` : ''}
      </p>
    </div>
  )
}
export function ProgramOverview({ programs }) {
  const appointments = programAppointments(programs)
  const next = appointments
    .filter((a) => isUpcoming(a))
    .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0]
  const stats = [
    ['Đang điều trị', programs.filter((p) => p.enrollment.status === 'active').length],
    ['Chương trình hoàn thành', programs.filter((p) => p.enrollment.status === 'completed').length],
    ['Buổi đã hoàn thành', appointments.filter((a) => a.status === 'completed').length],
  ]
  return (
    <section
      aria-label="Tổng quan chương trình"
      className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6"
    >
      {stats.map(([label, value]) => (
        <div key={label} className="cbt-surface p-4">
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-2 text-2xl font-semibold tabular-nums text-brand-700">{value}</p>
        </div>
      ))}
      <div className="cbt-surface p-4 sm:col-span-3">
        <p className="text-sm font-medium text-slate-500">Lịch hẹn gần nhất</p>
        <p className="mt-2 font-semibold">
          {next ? `${next.courseTitle} · Buổi ${next.sessionNumber}` : 'Chưa có lịch hẹn sắp tới'}
        </p>
        {next && (
          <p className="mt-1 text-sm text-slate-600">
            {dateLabel(next.scheduledAt)} · {next.durationMin} phút
          </p>
        )}
      </div>
    </section>
  )
}
export function ProgramCatalog({ programs, base, mine, canCancel, onCancel }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('q') || ''
  const setSearch = (value) => {
    const next = new URLSearchParams(searchParams)
    if (value) next.set('q', value)
    else next.delete('q')
    setSearchParams(next, { replace: true })
  }
  const [status, setStatus] = useState(DEFAULT_STATUS)
  const columns = useGridColumns({ sm: 2, md: 2, lg: 3 })
  const query = search.trim().toLocaleLowerCase('vi')
  const filtered = programs.filter(({ curriculum: c, enrollment: e, counselor }) => {
    if (status !== 'all' && e.status !== status) return false
    if (!query) return true
    // Tìm cả theo tham vấn viên (biệt danh + @mã) để client lọc ra đúng
    // những chương trình thuộc người đang đồng hành cùng mình.
    return `${c.title} ${c.summary || ''} ${counselor?.nickname || ''} ${counselor?.uniqueCode || ''}`
      .toLocaleLowerCase('vi')
      .includes(query)
  })
  return (
    <section aria-label="Các chương trình điều trị" className="space-y-4">
      <h2 className="text-xl font-semibold">Chương trình điều trị</h2>
      <div className="care-status-filters" role="group" aria-label="Lọc nhanh chương trình">
        {[
          ['all', 'Tất cả'],
          ['active', 'Đang điều trị'],
          ['completed', 'Đã hoàn thành'],
          ['paused', 'Tạm dừng'],
        ].map(([value, label]) => (
          <Button
            variant="ghost"
            key={value}
            type="button"
            aria-pressed={status === value}
            onClick={() => setStatus(value)}
          >
            {label}
            <span>
              {programs.filter((p) => value === 'all' || p.enrollment.status === value).length}
            </span>
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Tìm chương trình"
          placeholder="Tìm tên, mô tả chương trình hoặc biệt danh / @id tham vấn viên"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Filter
          label="Trạng thái chương trình"
          value={status}
          onChange={setStatus}
          options={{ all: 'Tất cả trạng thái', ...PROGRAM_STATUS }}
        />
      </div>
      <div className="flex items-center justify-between text-sm text-slate-500">
        <p>
          {filtered.length} / {programs.length} chương trình
        </p>
        {(search || status !== DEFAULT_STATUS) && (
          <Button
            variant="ghost"
            onClick={() => {
              setSearch('')
              setStatus('all')
            }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
      {filtered.length ? (
        <ScrollView
          label="Danh sách chương trình"
          height="min(60dvh, 560px)"
          items={filtered}
          columns={columns}
          renderPage={(items) => (
            <div className="care-program-grid grid auto-rows-fr items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ curriculum: c, enrollment: e, sessions, counselor }) => (
                <article
                  key={e.id}
                  className="care-program-card cbt-surface flex h-full min-w-0 flex-col gap-3 p-4"
                >
                  <p className="text-xs font-semibold text-brand-700">
                    {PROGRAM_STATUS[e.status] || e.status}
                  </p>
                  <Link
                    className="min-h-[2.75rem] text-base font-semibold leading-snug hover:text-brand-700 focus-visible:outline-brand-600"
                    to={`${base}/courses/${encodeURIComponent(c.id)}${mine ? '?tab=mine' : ''}`}
                  >
                    <h3>{c.title}</h3>
                  </Link>
                  <p className="line-clamp-2 min-h-[2.875rem] text-sm leading-relaxed text-slate-500">
                    {c.summary || 'Lộ trình được tham vấn viên xây dựng dành cho bạn.'}
                  </p>
                  {counselor && (
                    <div className="flex items-center gap-2.5 rounded-xl bg-slate-900/[0.035] px-2.5 py-2">
                      <UserAvatar
                        src={counselor.avatar ?? null}
                        name={counselor.nickname ?? ''}
                        size={28}
                        fallbackClassName="text-[11px] font-semibold text-white bg-brand-600"
                      />
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                          Tham vấn viên
                        </p>
                        <p className="truncate text-[13px] font-medium text-slate-800">
                          {formatDisplayIdentity(counselor.nickname, counselor.uniqueCode)}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="mt-auto flex justify-between gap-2 text-xs text-slate-500">
                    <span>{sessions.length} buổi</span>
                    <span>{e.progress}% hoàn thành</span>
                  </div>
                  <Progress value={e.progress} aria-label={`Tiến độ ${c.title}`} />
                  <CancellationInfo enrollment={e} />
                  <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
                    <Link
                      className="text-sm font-semibold text-brand-700"
                      to={`${base}/courses/${encodeURIComponent(c.id)}${mine ? '?tab=mine' : ''}`}
                    >
                      {['completed', 'dropped'].includes(e.status)
                        ? 'Xem lại hành trình'
                        : 'Vào chương trình'}{' '}
                      →
                    </Link>
                    {canCancel && ['active', 'paused'].includes(e.status) && (
                      <Button
                        variant="ghost"
                        className="text-rose-700"
                        onClick={() => onCancel({ curriculum: c, enrollment: e })}
                      >
                        Hủy chương trình
                      </Button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        />
      ) : (
        <p className="cbt-surface p-8 text-center text-slate-500">
          {programs.length
            ? 'Không tìm thấy chương trình phù hợp.'
            : 'Chưa có chương trình điều trị được giao.'}
        </p>
      )}
    </section>
  )
}
export function AppointmentCatalog({ programs, base }) {
  const [params] = useSearchParams()
  const legacyNotification = params.get('notification') === 'legacy'
  const [search, setSearch] = useState('')
  const [selectedStatus, setStatus] = useState(null)
  const [range, setRange] = useState(todayRange)
  const { from: fromDate, to: toDate } = range
  const [detail, setDetail] = useState(null)
  const requestedStatus = params.get('appointments')
  const status =
    selectedStatus ||
    (['upcoming', 'past', 'cancelled', 'all'].includes(requestedStatus)
      ? requestedStatus
      : 'upcoming')
  const filtered = programAppointments(programs)
    .filter(
      (a) =>
        `${a.courseTitle} ${a.title || ''} Buổi ${a.sessionNumber}`
          .toLocaleLowerCase('vi')
          .includes(search.trim().toLocaleLowerCase('vi')) &&
        (!fromDate || Date.parse(a.scheduledAt) >= new Date(`${fromDate}T00:00:00`).getTime()) &&
        (!toDate || Date.parse(a.scheduledAt) <= new Date(`${toDate}T23:59:59.999`).getTime()) &&
        (status === 'all' ||
          (status === 'upcoming'
            ? isUpcoming(a)
            : status === 'cancelled'
              ? a.status === 'cancelled'
              : a.status !== 'cancelled' && !isUpcoming(a))),
    )
    .sort((a, b) =>
      status === 'upcoming'
        ? Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt)
        : Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt),
    )
  return (
    <section
      id="appointment-history"
      aria-label="Lịch hẹn với tham vấn viên"
      className={`cbt-surface space-y-4 p-6 ${legacyNotification ? 'ring-2 ring-brand-500' : ''}`}
    >
      <h2 className="text-lg font-semibold">Lịch hẹn với tham vấn viên</h2>
      {legacyNotification && (
        <p role="status" className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
          Thông báo cũ chưa lưu lịch hẹn cụ thể. Danh sách đang hiển thị tất cả lịch hẹn, gồm lịch
          đã kết thúc và đã hủy, để bạn đối chiếu.
        </p>
      )}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input
          aria-label="Tìm lịch hẹn"
          placeholder="Tìm theo chương trình"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Filter
          label="Trạng thái lịch hẹn"
          value={status}
          onChange={setStatus}
          options={{
            upcoming: 'Sắp tới / đang diễn ra',
            past: 'Đã kết thúc',
            cancelled: 'Đã hủy',
            all: 'Tất cả lịch hẹn',
          }}
        />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-80">
          <DateRangePicker value={range} onChange={setRange} />
        </div>
        <Button
          variant="outline"
          onClick={() => {
            setSearch('')
            setStatus('upcoming')
            setRange(todayRange())
          }}
        >
          Xóa bộ lọc lịch hẹn
        </Button>
      </div>
      {fromDate && toDate && fromDate > toDate && (
        <p role="alert" className="text-sm text-rose-700">
          Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.
        </p>
      )}
      <p className="text-sm text-slate-500">
        {filtered.length} / {programAppointments(programs).length} lịch hẹn
      </p>
      {filtered.length ? (
        <ScrollView
          label="Danh sách lịch hẹn"
          height="min(45dvh, 400px)"
          items={filtered}
          renderPage={(items) => (
            <ul className="space-y-3">
              {items.map((a) => (
                <li key={a.id}>
                  <Link
                    className="block rounded-xl border p-4 transition-colors hover:bg-slate-50"
                    to={`${base}/courses/${encodeURIComponent(a.courseId)}?sessionNumber=${a.sessionNumber}&appointmentId=${encodeURIComponent(a.id)}`}
                  >
                    <p className="font-medium">
                      {a.courseTitle} · Buổi {a.sessionNumber}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {dateLabel(a.scheduledAt)} · {a.durationMin} phút ·{' '}
                      {APPOINTMENT_STATUS[a.status] || a.status}
                      {a.status === 'scheduled' && !isUpcoming(a) ? ' · Đã qua giờ hẹn' : ''}
                    </p>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 cursor-pointer"
                    aria-label={`Xem chi tiết lịch hẹn ${a.courseTitle} · Buổi ${a.sessionNumber}`}
                    onClick={() => setDetail(a)}
                  >
                    Xem chi tiết lịch hẹn
                  </Button>
                </li>
              ))}
            </ul>
          )}
        />
      ) : (
        <p className="py-6 text-sm text-slate-500">Không có lịch hẹn phù hợp.</p>
      )}
      <Dialog
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetail(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chi tiết lịch hẹn</DialogTitle>
            <DialogDescription>
              {detail?.courseTitle} · Buổi {detail?.sessionNumber}
            </DialogDescription>
          </DialogHeader>
          {detail && (
            <div className="space-y-3 text-sm">
              {detail.title && <p className="font-semibold">{detail.title}</p>}
              <p>Thời gian: {dateLabel(detail.scheduledAt)}</p>
              <p>Thời lượng: {detail.durationMin} phút</p>
              <p>Trạng thái: {APPOINTMENT_STATUS[detail.status] || 'Chưa xác định'}</p>
              {detail.cancellationReason && <p>Lý do hủy: {detail.cancellationReason}</p>}
              <Button asChild>
                <Link
                  to={`${base}/courses/${encodeURIComponent(detail.courseId)}?sessionNumber=${detail.sessionNumber}&appointmentId=${encodeURIComponent(detail.id)}`}
                >
                  Mở buổi trị liệu
                </Link>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
