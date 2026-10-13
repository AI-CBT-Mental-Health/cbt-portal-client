/**
 * @file recurringEngine — expand recurring rule → occurrences[].
 *
 * RFC-like rule shape:
 * {
 *   id, frequency: 'daily'|'weekly'|'monthly',
 *   interval: 1,
 *   byDay: ['MO', 'WE', 'FR'],
 *   timeOfDay: '14:00',
 *   startDate, endDate,
 *   count,
 *   exceptions: ['2026-10-15T14:00:00Z', ...]
 * }
 *
 * Returns array of Date instances where the session fires.
 */

import { addDays, addMonths, addWeeks, getIsoDayCode, setTimeOfDay, startOfDay } from './calendarUtils'

const ISO_DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']

/**
 * Expand rule → array of Date occurrences within [rangeStart, rangeEnd].
 * @param {object} rule
 * @param {Date|string} rangeStart
 * @param {Date|string} rangeEnd
 * @returns {Date[]}
 */
export function expandRecurring(rule, rangeStart, rangeEnd) {
  if (!rule || !rule.frequency) return []

  const start = startOfDay(rangeStart)
  const end = startOfDay(rangeEnd)

  // Determine rule start
  const ruleStart = rule.startDate ? startOfDay(rule.startDate) : start
  // Determine rule end (count OR endDate)
  const ruleEnd = rule.endDate ? startOfDay(rule.endDate) : end

  // Build occurrences in [max(ruleStart, rangeStart), min(ruleEnd, rangeEnd)]
  const actualStart = ruleStart > start ? ruleStart : start
  const actualEnd = ruleEnd < end ? ruleEnd : end

  if (actualStart > actualEnd) return []

  const occurrences = []
  let cursor = new Date(actualStart)
  let count = 0

  while (cursor <= actualEnd && (!rule.count || count < rule.count)) {
    const dayMatches = byDayMatches(rule.byDay || [], cursor)
    const shouldFire =
      rule.frequency === 'daily'
        ? true
        : rule.frequency === 'weekly'
          ? dayMatches
          : rule.frequency === 'monthly'
            ? cursor.getDate() === ruleStart.getDate()
            : false

    if (shouldFire) {
      const occurrence = setTimeOfDay(cursor, rule.timeOfDay || '09:00')
      // Skip exceptions
      if (!isException(rule.exceptions || [], occurrence)) {
        occurrences.push(occurrence)
        count++
      }
    }

    // Move cursor
    cursor = nextCursor(cursor, rule, ruleStart)
  }

  return occurrences
}

/**
 * Check if date matches any of the ISO day codes in byDay array.
 */
function byDayMatches(byDay, d) {
  if (!byDay || byDay.length === 0) return true
  return byDay.includes(getIsoDayCode(d))
}

/**
 * Check if date is in exceptions list.
 */
function isException(exceptions, d) {
  return exceptions.some((ex) => {
    const exDate = new Date(ex)
    return exDate.getTime() === d.getTime()
  })
}

/**
 * Move cursor based on frequency + interval.
 */
function nextCursor(cursor, rule, ruleStart) {
  if (rule.frequency === 'daily') {
    return addDays(cursor, rule.interval || 1)
  }
  if (rule.frequency === 'weekly') {
    return addDays(cursor, 1)
  }
  if (rule.frequency === 'monthly') {
    return addDays(cursor, 1) // we'll filter by date later
  }
  return addDays(cursor, 1)
}

/**
 * Materialize a recurring rule to actual session instances within [start, end].
 * Each occurrence → { ruleId, scheduledAt, duration, ...props }
 *
 * @param {object} rule
 * @param {Date|string} rangeStart
 * @param {Date|string} rangeEnd
 * @param {object} [template] - template fields (title, clientId, etc.)
 * @returns {object[]}
 */
export function materializeRule(rule, rangeStart, rangeEnd, template = {}) {
  const dates = expandRecurring(rule, rangeStart, rangeEnd)
  return dates.map((date, i) => ({
    ...template,
    id: `${rule.id}-occ-${i}`,
    recurringRuleId: rule.id,
    scheduledAt: date.toISOString(),
    sessionNumber: (template.sessionNumber || 0) + i,
  }))
}

/**
 * Get the next occurrence from a rule after `from` date.
 */
export function nextOccurrence(rule, from = new Date()) {
  const occurrences = expandRecurring(rule, from, addDays(from, 365))
  return occurrences[0] || null
}

/**
 * Generate ICS-like RRULE string from rule object.
 */
export function toRrule(rule) {
  const parts = [`FREQ=${rule.frequency.toUpperCase()}`]
  if (rule.interval && rule.interval > 1) parts.push(`INTERVAL=${rule.interval}`)
  if (rule.byDay?.length) parts.push(`BYDAY=${rule.byDay.join(',')}`)
  if (rule.endDate) {
    const end = new Date(rule.endDate)
    const y = end.getUTCFullYear()
    const m = String(end.getUTCMonth() + 1).padStart(2, '0')
    const d = String(end.getUTCDate()).padStart(2, '0')
    parts.push(`UNTIL=${y}${m}${d}T000000Z`)
  }
  if (rule.count) parts.push(`COUNT=${rule.count}`)
  return parts.join(';')
}