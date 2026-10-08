/**
 * Format alias hien thi cho counselor.
 *
 * ADR-002 §3.2 (alias per-conversation):
 * Alias server-side generate (4 ky tu base32), FE chi can prepend prefix.
 */

const ALIAS_PREFIX = 'Bệnh nhân #'

/**
 * Format alias de hien thi trong UI.
 * Input: "A47B" -> "Bệnh nhân #A47B".
 * @param {string} rawAlias
 * @returns {string}
 */
export function formatAlias(rawAlias) {
  if (!rawAlias) return 'Bệnh nhân #????'
  return `${ALIAS_PREFIX}${rawAlias.toUpperCase()}`
}
