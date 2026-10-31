import DOMPurify from 'dompurify'

/**
 * @file Pure helpers for article authoring: slug options, read-time options and
 * HTML sanitising. Kept free of React so every rule can be unit tested.
 */

/** Preset reading times (minutes) offered in the admin select. */
export const READ_TIME_OPTIONS = [1, 2, 3, 5, 7, 10, 15, 20, 30, 45, 60]

export const ARTICLE_CATEGORIES = [
  'CBT',
  'Trầm cảm',
  'Lo âu',
  'Mất ngủ',
  'Căng thẳng',
  'Mindfulness',
  'Tuổi teen',
  'Sau sinh',
  'Hỗ trợ gia đình',
  'Cộng đồng',
  'Khủng hoảng',
]

/** Only web/mail/phone links are accepted (blocks `javascript:` and `data:`). */
export function normalizeLinkHref(raw) {
  const value = String(raw ?? '').trim()
  if (!value) return ''
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) return ''
  return `https://${value.replace(/^\/+/, '')}`
}

/** Server-side limit for `readTime` (see contentAdmin.routes.ts). */
const READ_TIME_MAX = 120
const WORDS_PER_MINUTE = 200
const SLUG_MAX_LENGTH = 80

/**
 * Convert a (Vietnamese) title into a URL-friendly slug.
 *
 * @param {string} input
 * @returns {string} lowercase ASCII, words joined by single dashes
 */
export function slugify(input = '') {
  return String(input ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/g, '')
}

/**
 * Slug suggestions for the select box. The current value is always kept as an
 * option so editing an old article never silently changes its URL.
 *
 * @param {{title?: string, category?: string, year?: number, current?: string}} params
 * @returns {string[]} unique, non-empty slugs; current value first when present
 */
export function buildSlugOptions({ title = '', category = '', year, current = '' } = {}) {
  const base = slugify(title)
  const cat = slugify(category)
  const suffix = year ? String(year) : ''

  const suggestions = []
  if (base) {
    suggestions.push(base)
    if (cat) suggestions.push(`${cat}-${base}`)
    if (suffix) suggestions.push(`${base}-${suffix}`)
  }

  const all = current ? [current, ...suggestions] : suggestions
  return [...new Set(all.filter(Boolean))]
}

/** Preset read times plus the current value (when it is not one of the presets). */
export function buildReadTimeOptions(current) {
  const value = Number(current)
  const set = new Set(READ_TIME_OPTIONS)
  if (Number.isInteger(value) && value >= 1 && value <= READ_TIME_MAX) set.add(value)
  return [...set].sort((a, b) => a - b)
}

/** Visible text of an HTML string (tags and entities removed). */
export function htmlToPlainText(html = '') {
  return String(html ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&[a-z]+;|&#\d+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Suggest a reading time from article content.
 *
 * @param {string} html
 * @returns {number} whole minutes in [1, 120]
 */
export function estimateReadTime(html) {
  const text = htmlToPlainText(html)
  const words = text ? text.split(' ').length : 0
  return Math.min(READ_TIME_MAX, Math.max(1, Math.ceil(words / WORDS_PER_MINUTE)))
}

/** CSS that could load remote resources or run script; such `style` attrs are dropped. */
const UNSAFE_STYLE = /url\s*\(|expression\s*\(|@import|javascript:/i

let hooksInstalled = false

function installHooks() {
  if (hooksInstalled) return
  hooksInstalled = true

  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    if (data.attrName === 'style' && UNSAFE_STYLE.test(data.attrValue)) {
      data.keepAttr = false
    }
  })

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer')
    }
  })
}

/**
 * Sanitise article HTML before it is rendered with `dangerouslySetInnerHTML`
 * (public page and admin preview). Allows the rich-text subset TipTap produces
 * (formatting, tables, images, inline colours) and strips scripts, event
 * handlers and `javascript:` URLs.
 *
 * @param {string|null|undefined} html
 * @returns {string}
 */
export function sanitizeArticleHtml(html) {
  if (!html) return ''
  installHooks()
  return DOMPurify.sanitize(String(html), {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target'],
  })
}
