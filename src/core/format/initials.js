/**
 * initials — Lay 1-2 chu cai dau tu chuoi (ten nguoi, tieu de) de hien thi
 * fallback khi Cloudinary asset loi/404. Bo diacritics, lowercase ASCII.
 *
 * @param {string} s
 * @param {number} [max=2]
 * @returns {string}
 *
 * @example
 *   initials('Trầm cảm có phải là yếu đuối?') // 'TC'
 *   initials('CBT hoạt động như thế nào?')      // 'CH'
 */
export function initials(s = '', max = 2) {
  if (!s) return '··'
  // Bo cac ky tu dac biet + tach tu. Uu tien chu cai ASCII; fallback ky tu dau.
  const cleaned = s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
  const words = cleaned.split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    // Neu toan ky tu dac biet (vd tieng Viet khong dau) → lay 2 ky tu dau
    return s.slice(0, max).toUpperCase()
  }
  return words
    .slice(0, max)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}
