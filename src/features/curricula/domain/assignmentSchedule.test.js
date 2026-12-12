import { describe, expect, it } from 'vitest'

import { groupByDay, localDay, scheduleOf, toCalendarEvent } from './assignmentSchedule'

describe('assignmentSchedule', () => {
  it('bài có hạn nộp nằm ở ngày hạn, 23:59 giờ Việt Nam', () => {
    const schedule = scheduleOf({ dueDate: '2026-11-30', createdAt: '2026-11-06T07:37:22.662Z' })
    expect(schedule).toEqual({
      day: '2026-11-30',
      scheduledAt: '2026-11-30T23:59:00+07:00',
      kind: 'due',
    })
  })

  it('bài không có hạn nộp rơi vào ngày giao theo giờ địa phương', () => {
    const schedule = scheduleOf({ dueDate: null, createdAt: '2026-11-29T09:15:00.000Z' })
    expect(schedule.kind).toBe('assigned')
    expect(schedule.day).toBe(localDay(new Date('2026-11-29T09:15:00.000Z')))
    expect(new Date(schedule.scheduledAt).toISOString()).toBe('2026-11-29T09:15:00.000Z')
  })

  it('bài giao sát nửa đêm không bị lệch sang ngày khác', () => {
    const late = scheduleOf({ dueDate: null, createdAt: '2026-12-11T17:30:00.000Z' })
    expect(late.day).toBe(localDay(new Date('2026-12-11T17:30:00.000Z')))
  })

  it('toCalendarEvent giữ mốc và nhãn trạng thái cho mọi chế độ xem', () => {
    const event = toCalendarEvent({
      id: 'x',
      title: 'Thư giãn (tr. 145)',
      dueDate: null,
      status: 'graded',
      createdAt: '2026-12-01T02:00:00.000Z',
    })
    expect(event.label).toBe('Thư giãn')
    expect(event.stateLabel).toBe('Đã chấm')
    expect(event.title).toBe('Thư giãn · Đã chấm')
    expect(event.status).toBe('completed')
    expect(event.kind).toBe('assigned')
  })

  it('groupByDay gom theo ngày và sắp xếp trong ngày theo giờ', () => {
    const events = [
      toCalendarEvent({ id: '1', title: 'B', dueDate: null, createdAt: '2026-12-02T09:00:00Z' }),
      toCalendarEvent({
        id: '2',
        title: 'A',
        dueDate: '2026-12-02',
        createdAt: '2026-12-01T09:00:00Z',
      }),
      toCalendarEvent({
        id: '3',
        title: 'C',
        dueDate: '2026-12-02',
        createdAt: '2026-12-01T09:00:00Z',
      }),
    ]
    const groups = groupByDay(events)
    expect([...groups.keys()]).toEqual(['2026-12-02'])
    expect(groups.get('2026-12-02').map((e) => e.id)).toEqual(['1', '2', '3'])
  })

  it('bài không hạn dùng chung ô ngày với bài có hạn cùng ngày', () => {
    const due = toCalendarEvent({ id: 'd', title: 'Hạn', dueDate: '2026-12-05' })
    const assigned = toCalendarEvent({
      id: 'a',
      title: 'Giao',
      dueDate: null,
      createdAt: new Date('2026-12-05T03:00:00').toISOString(),
    })
    expect(due.day).toBe('2026-12-05')
    expect(assigned.day).toBe('2026-12-05')
    expect(groupByDay([due, assigned]).get(due.day)).toHaveLength(2)
  })
})
