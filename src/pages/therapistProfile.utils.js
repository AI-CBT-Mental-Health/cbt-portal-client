export function parseCurrencyInput(value) {
  const digits = String(value).replace(/\D/g, '')
  return digits ? Number(digits) : 0
}

export function sanitizeLegacyText(value) {
  return String(value ?? '')
    .replace(/asdasd/gi, '')
    .trim()
}

export function sanitizeLegacyList(value) {
  if (Array.isArray(value)) return value.map(sanitizeLegacyText).filter(Boolean)
  if (typeof value !== 'string') return []
  return value.split(',').map(sanitizeLegacyText).filter(Boolean)
}
