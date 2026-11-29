/**
 * @file icsExporter.test.js — unit tests for ICS generation.
 */

import { describe, expect, it } from 'vitest'

import {
  downloadIcs,
  exportSummary,
  groupByDate,
  toIcs,
} from '@/features/schedule/domain/icsExporter'

const SAMPLE = [
  {
    id: 'ses-1',
    title: 'Buổi 1 — CBT',
    scheduledAt: '2026-10-05T09:00:00+07:00',
    duration: 60,
    type: 'chat',
    // Trước đây field videoUrl gắn với type='video'. Hệ thống hiện chỉ hỗ
    // trợ chat ẩn danh, nhưng field videoUrl vẫn tồn tại trên schema để
    // tương thích data cũ — exporter vẫn xuất URL nếu có.
    videoUrl: 'https://meet.example.com/abc',
    clientName: 'Nguyễn Văn A',
    location: null,
    status: 'scheduled',
  },
  {
    id: 'ses-2',
    title: 'Buổi 2 — Thought Record',
    scheduledAt: '2026-10-05T14:00:00+07:00',
    duration: 50,
    type: 'chat',
    location: 'Phòng 305',
    status: 'completed',
  },
  {
    id: 'ses-3',
    title: 'Buổi intake',
    scheduledAt: '2026-10-06T11:00:00+07:00',
    duration: 30,
    type: 'chat',
    videoUrl: 'https://meet.example.com/def',
    clientName: 'Trần Thị B',
    status: 'scheduled',
  },
]

describe('toIcs', () => {
  it('starts with VCALENDAR', () => {
    const ics = toIcs(SAMPLE)
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
  })

  it('includes all sessions as VEVENTs', () => {
    const ics = toIcs(SAMPLE)
    const events = ics.match(/BEGIN:VEVENT/g) || []
    expect(events).toHaveLength(SAMPLE.length)
  })

  it('includes essential fields', () => {
    const ics = toIcs([SAMPLE[0]])
    expect(ics).toContain('UID:ses-1')
    expect(ics).toContain('SUMMARY:Buổi 1 — CBT')
    expect(ics).toContain('DTSTART:')
    expect(ics).toContain('DTEND:')
  })

  it('uses CRLF line endings (RFC 5545)', () => {
    const ics = toIcs(SAMPLE)
    expect(ics).toContain('\r\n')
  })

  it('escapes special characters', () => {
    const escaped = toIcs([
      {
        id: 'test',
        title: 'Title with, comma; semi\\back',
        scheduledAt: '2026-10-05T09:00:00+07:00',
        duration: 60,
      },
    ])
    expect(escaped).toContain('\\,')
    expect(escaped).toContain('\\;')
    expect(escaped).toContain('\\\\')
  })

  it('includes LOCATION when present', () => {
    const ics = toIcs([SAMPLE[1]])
    expect(ics).toContain('LOCATION:Phòng 305')
  })

  it('includes URL when videoUrl is set', () => {
    const ics = toIcs([SAMPLE[0]])
    expect(ics).toContain('URL:https://meet.example.com/abc')
  })

  it('exports expanded recurring appointments without creating an infinite weekly series', () => {
    const ics = toIcs([{ ...SAMPLE[0], recurringRuleId: 'rule-1' }])
    expect(ics).not.toContain('RRULE:')
    expect(ics).toContain('DTSTART:20261005T020000Z')
  })

  it('handles empty sessions array', () => {
    const ics = toIcs([])
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('END:VCALENDAR')
    expect(ics.match(/BEGIN:VEVENT/g) || []).toHaveLength(0)
  })

  it('converts status to ICS STATUS', () => {
    const completed = toIcs([{ ...SAMPLE[1], status: 'cancelled' }])
    expect(completed).toContain('STATUS:CANCELLED')
  })
})

describe('groupByDate', () => {
  it('groups sessions by date', () => {
    const groups = groupByDate(SAMPLE)
    expect(groups.size).toBe(2) // 2 unique dates
    expect(
      groups.get(SAMPLE[0].scheduledAt ? new Date(SAMPLE[0].scheduledAt).toDateString() : ''),
    ).toHaveLength(2)
  })
})

describe('exportSummary', () => {
  it('returns descriptive summary', () => {
    const summary = exportSummary(SAMPLE)
    expect(summary).toContain('3 buổi')
    expect(summary).toContain('1 đã hoàn thành')
    expect(summary).toContain('2 sắp tới')
  })
})

describe('downloadIcs', () => {
  it('does not throw when called (no DOM)', () => {
    // In jsdom env, document is available; just verify no throw
    expect(() => downloadIcs(SAMPLE, 'test.ics')).not.toThrow()
  })
})
