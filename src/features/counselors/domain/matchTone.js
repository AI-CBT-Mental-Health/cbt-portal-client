/**
 * Match score presentation helpers. Pure functions so the thresholds live in
 * one place and the UI only maps the result to classes.
 */

const TONES = {
  none: { text: 'text-slate-400', dot: 'bg-slate-300' },
  high: { text: 'text-emerald-600', dot: 'bg-emerald-500' },
  mid: { text: 'text-cyan-600', dot: 'bg-cyan-500' },
  low: { text: 'text-amber-600', dot: 'bg-amber-500' },
}

/**
 * @param {number | undefined} score - 0..100, undefined when the list is not ranked
 * @returns {{ text: string, dot: string }}
 */
export function matchTone(score) {
  if (typeof score !== 'number') return TONES.none
  if (score >= 80) return TONES.high
  if (score >= 60) return TONES.mid
  return TONES.low
}

/**
 * Last two words of a Vietnamese full name, first letters, upper-cased.
 * @param {string | undefined} fullName
 * @returns {string}
 */
export function counselorInitials(fullName) {
  const letters = (fullName ?? '')
    .replace(/\(\s*@[^)]*\)/g, '')
    .replace(/[^\p{L}\p{M}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(-2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
  return letters || 'TV'
}
