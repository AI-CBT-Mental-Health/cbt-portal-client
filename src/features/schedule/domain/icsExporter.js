/**
 * @file icsExporter — generate iCalendar (RFC 5545) ICS file string.
 *
 * Output format:
 * BEGIN:VCALENDAR
 *   BEGIN:VEVENT
 *     UID:xxx
 *     SUMMARY:xxx
 *     DTSTART:20260524T090000
 *     DTEND:20260524T100000
 *     ...
 *   END:VEVENT
 * END:VCALENDAR
 */

/**
 * Convert Date to ICS datetime format YYYYMMDDTHHMMSSZ.
 * @param {Date|string} d
 * @returns {string}
 */
function toIcsDateTime(d) {
  const date = new Date(d)
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  const h = String(date.getUTCHours()).padStart(2, '0')
  const min = String(date.getUTCMinutes()).padStart(2, '0')
  const s = String(date.getUTCSeconds()).padStart(2, '0')
  return `${y}${m}${day}T${h}${min}${s}Z`
}

/**
 * Escape ICS special chars per RFC 5545.
 */
function escapeIcs(text) {
  if (text == null) return ''
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/**
 * Generate ICS content from list of sessions.
 * @param {object[]} sessions
 * @param {object} [options] - { organizer, calName }
 * @returns {string}
 */
export function toIcs(sessions, options = {}) {
  const { organizer = 'therapist@cbt-portal.local', calName = 'CBT Sessions' } = options

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MIND//Schedule//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(calName)}`,
  ]

  for (const s of sessions) {
    lines.push('BEGIN:VEVENT')
    lines.push(`UID:${s.id || `evt-${Date.now()}`}@cbt-portal.local`)
    lines.push(`DTSTAMP:${toIcsDateTime(new Date())}`)
    lines.push(`DTSTART:${toIcsDateTime(s.scheduledAt)}`)
    lines.push(
      `DTEND:${toIcsDateTime(new Date(new Date(s.scheduledAt).getTime() + (s.duration || 60) * 60000))}`,
    )
    lines.push(`SUMMARY:${escapeIcs(s.title || 'Phiên điều trị')}`)
    if (s.description || s.title) {
      lines.push(`DESCRIPTION:${escapeIcs(s.description || s.title)}`)
    }
    if (s.location) {
      lines.push(`LOCATION:${escapeIcs(s.location)}`)
    }
    if (s.videoUrl) {
      lines.push(`URL:${escapeIcs(s.videoUrl)}`)
    }
    lines.push(`ORGANIZER;CN=${escapeIcs(organizer)}:mailto:${organizer}`)
    if (s.clientName) {
      lines.push(
        `ATTENDEE;CN=${escapeIcs(s.clientName)};ROLE=REQ-PARTICIPANT:mailto:${s.clientId || 'unknown'}@client.local`,
      )
    }
    if (s.status) {
      const statusMap = {
        scheduled: 'CONFIRMED',
        completed: 'CONFIRMED',
        in_progress: 'CONFIRMED',
        cancelled: 'CANCELLED',
      }
      lines.push(`STATUS:${statusMap[s.status] || 'CONFIRMED'}`)
    }
    if (s.recurringRuleId) {
      // Note: full RRULE expansion is non-trivial; embed a generic RRULE hint
      lines.push(`RRULE:FREQ=WEEKLY`)
    }
    lines.push('END:VEVENT')
  }

  lines.push('END:VCALENDAR')

  return lines.join('\r\n')
}

/**
 * Trigger browser download of ICS file.
 * @param {object[]} sessions
 * @param {string} [filename] - default 'cbt-schedule.ics'
 * @param {object} [options]
 */
export function downloadIcs(sessions, filename = 'cbt-schedule.ics', options) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return

  const ics = toIcs(sessions, options)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Group sessions by date — useful for multi-day exports.
 */
export function groupByDate(sessions) {
  const groups = new Map()
  for (const s of sessions) {
    const key = new Date(s.scheduledAt).toDateString()
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(s)
  }
  return groups
}

/**
 * Get human-readable summary.
 */
export function exportSummary(sessions) {
  const total = sessions.length
  const completed = sessions.filter((s) => s.status === 'completed').length
  const upcoming = sessions.filter((s) => s.status === 'scheduled').length
  return `${total} buổi (${completed} đã hoàn thành, ${upcoming} sắp tới)`
}
