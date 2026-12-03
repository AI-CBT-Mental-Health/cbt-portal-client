/**
 * @file conflictDetector — detect overlap giữa các sessions.
 *
 * Quy tắc conflict: cùng counselorId + overlap thời gian.
 * Trả về mảng conflict pairs với overlap minutes.
 */

/**
 * Detect all conflicts in a list of sessions.
 * @param {object[]} sessions
 * @returns {Array<{ sessionA: object, sessionB: object, overlapMin: number }>}
 */
export function detectConflicts(sessions) {
  const conflicts = []

  // BUG UI: session chưa gán title/clientName (`null`/rỗng) làm banner hiển thị
  // `Buổi "" trùng với ""` rất khó đọc và gây nhiễu. Lọc ra trước khi detect.
  // Conflict thật giữa 2 buổi có title vẫn được phát hiện bình thường.
  const named = sessions.filter(
    (s) =>
      s.status !== 'cancelled' &&
      ((s.title ?? '').trim() !== '' || (s.clientName ?? '').trim() !== ''),
  )

  for (let i = 0; i < named.length; i++) {
    for (let j = i + 1; j < named.length; j++) {
      const a = named[i]
      const b = named[j]

      // Same counselor check
      if (a.counselorId !== b.counselorId) continue
      // Different counselor → no conflict

      const overlap = getOverlapMinutes(a, b)
      if (overlap > 0) {
        conflicts.push({
          sessionA: a,
          sessionB: b,
          overlapMin: overlap,
        })
      }
    }
  }

  return conflicts
}

/**
 * Get overlap minutes between two sessions.
 * @param {object} a - { scheduledAt, duration }
 * @param {object} b - { scheduledAt, duration }
 * @returns {number} 0 if no overlap, otherwise > 0
 */
export function getOverlapMinutes(a, b) {
  const aStart = new Date(a.scheduledAt).getTime()
  const aEnd = aStart + (a.duration || 60) * 60000
  const bStart = new Date(b.scheduledAt).getTime()
  const bEnd = bStart + (b.duration || 60) * 60000

  const overlapStart = Math.max(aStart, bStart)
  const overlapEnd = Math.min(aEnd, bEnd)

  return Math.max(0, (overlapEnd - overlapStart) / 60000)
}

/**
 * Detect conflict for a single session against a list (used on add/edit).
 * @param {object} newSession
 * @param {object[]} existing
 * @returns {Array<{ session: object, overlapMin: number }>}
 */
export function detectConflictsForSession(newSession, existing) {
  if (newSession.status === 'cancelled') return []
  return existing
    .filter(
      (s) =>
        s.status !== 'cancelled' &&
        s.id !== newSession.id &&
        s.counselorId === newSession.counselorId,
    )
    .map((s) => ({ session: s, overlapMin: getOverlapMinutes(newSession, s) }))
    .filter((c) => c.overlapMin > 0)
}

/**
 * Group conflicts by counselor for cleaner display.
 * @param {Array<{ sessionA, sessionB, overlapMin }>} conflicts
 * @returns {Map<string, Array>}
 */
export function groupConflictsByCounselor(conflicts) {
  const map = new Map()
  for (const c of conflicts) {
    const id = c.sessionA.counselorId
    if (!map.has(id)) map.set(id, [])
    map.get(id).push(c)
  }
  return map
}

/**
 * Compute severity rating for conflict (used in warning UI).
 * @param {number} overlapMin
 * @returns {'none' | 'warning' | 'error'}
 */
export function detectSeverity(overlapMin) {
  if (overlapMin === 0) return 'none'
  if (overlapMin < 15) return 'warning'
  return 'error'
}

/**
 * Check if a session would conflict with any other if rescheduled to new time/duration.
 * @param {object} modified - { id, counselorId, scheduledAt, duration }
 * @param {object[]} allSessions
 * @returns {boolean}
 */
export function hasConflict(modified, allSessions) {
  return detectConflictsForSession(modified, allSessions).length > 0
}
