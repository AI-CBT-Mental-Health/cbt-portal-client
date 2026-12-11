import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { withoutBookPages } from '../domain/bookDisplay'

import { LessonWorksheet } from './LessonWorksheet'

import {
  Button,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { addDays, addMonths, addWeeks } from '@/features/schedule/domain/calendarUtils'
import { DateNavigator } from '@/features/schedule/ui/DateNavigator'
import { MonthView } from '@/features/schedule/ui/MonthView'

const submitted = (item) => ['submitted', 'graded'].includes(item.status)
const stateLabel = (item) =>
  submitted(item) ? (item.status === 'graded' ? 'Đã chấm' : 'Đã nộp') : 'Chưa nộp'

export function AssignmentCalendar({ assignments = [] }) {
  const [params, setParams] = useSearchParams()
  const [date, setDate] = useState(() => {
    const parsed = new Date(
      `${params.get('date') || new Date().toLocaleDateString('en-CA')}T12:00:00`,
    )
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed
  })
  const [view, setView] = useState('month')
  const [filter, setFilter] = useState('all')
  const selected = assignments.find((item) => item.id === params.get('exerciseId'))
  const filtered = assignments.filter(
    (item) => filter === 'all' || (filter === 'submitted' ? submitted(item) : !submitted(item)),
  )
  const events = filtered
    .filter((item) => item.dueDate)
    .map((item) => ({
      ...item,
      title: `${withoutBookPages(item.title)} · ${stateLabel(item)}`,
      scheduledAt: `${item.dueDate.slice(0, 10)}T23:59:00+07:00`,
      status: submitted(item) ? 'completed' : 'scheduled',
    }))
  const open = (item) => {
    const next = new URLSearchParams(params)
    if (item) next.set('exerciseId', item.id)
    else next.delete('exerciseId')
    setParams(next)
  }
  const move = (step) =>
    setDate(
      view === 'month'
        ? addMonths(date, step)
        : view === 'week'
          ? addWeeks(date, step)
          : addDays(date, step),
    )
  const visible = events
    .filter((item) => {
      const day = new Date(item.scheduledAt)
      if (view === 'day') return day.toDateString() === date.toDateString()
      if (view === 'week') {
        const start = new Date(date)
        start.setDate(date.getDate() - ((date.getDay() + 6) % 7))
        start.setHours(0, 0, 0, 0)
        return day >= start && day < addDays(start, 7)
      }
      return true
    })
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))
  if (selected)
    return (
      <section className="space-y-4">
        <Button variant="outline" onClick={() => open(null)}>
          Về lịch bài tập
        </Button>
        <LessonWorksheet key={selected.id} exercise={selected} />
      </section>
    )
  return (
    <section aria-label="Lịch bài tập" className="cbt-surface space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Lịch bài tập</h2>
          <p className="mt-2 text-sm text-slate-500">
            {assignments.filter(submitted).length}/{assignments.length} bài đã nộp
          </p>
        </div>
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
      <p className="text-sm text-slate-500">
        Hạn nộp lúc 23:59 giờ Việt Nam. Chọn bài trên lịch để đọc tài liệu và nộp bài.
      </p>
      <h3 className="font-semibold">
        {date.toLocaleDateString('vi-VN', {
          month: 'long',
          year: 'numeric',
          ...(view === 'day' ? { day: 'numeric' } : {}),
        })}
      </h3>
      <DateNavigator
        view={view}
        onViewChange={setView}
        onPrev={() => move(-1)}
        onNext={() => move(1)}
        onToday={() => setDate(new Date())}
      />
      {view === 'month' ? (
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            <MonthView
              date={date}
              readOnly
              itemLabel="bài tập"
              sessions={events}
              onSessionClick={open}
              onDayClick={(day) => {
                setDate(day)
                setView('day')
              }}
              onEmptySlotClick={(day) => {
                setDate(day)
                setView('day')
              }}
            />
          </div>
        </div>
      ) : (
        <ul className="space-y-2">
          {visible.map((item) => (
            <li key={item.id}>
              <Button
                variant="outline"
                className="h-auto w-full justify-start whitespace-normal p-4 text-left"
                onClick={() => open(item)}
              >
                {item.dueDate.slice(0, 10)} · {item.title}
              </Button>
            </li>
          ))}
          {!visible.length && (
            <li className="py-6 text-slate-500">Không có bài đến hạn trong khoảng này.</li>
          )}
        </ul>
      )}
      <div>
        <h3 className="mb-3 font-semibold">Bài không có hạn nộp</h3>
        <div className="flex flex-wrap gap-2">
          {filtered
            .filter((item) => !item.dueDate)
            .map((item) => (
              <Button key={item.id} variant="outline" onClick={() => open(item)}>
                {withoutBookPages(item.title)}
              </Button>
            ))}
        </div>
      </div>
      {!assignments.length && <p>Chưa có bài tập được giao.</p>}
    </section>
  )
}
