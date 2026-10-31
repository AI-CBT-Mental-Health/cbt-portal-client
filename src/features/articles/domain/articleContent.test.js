import { describe, expect, it } from 'vitest'

import {
  buildReadTimeOptions,
  buildSlugOptions,
  estimateReadTime,
  htmlToPlainText,
  normalizeLinkHref,
  sanitizeArticleHtml,
  slugify,
} from './articleContent'

describe('normalizeLinkHref', () => {
  it('keeps http(s), mailto and tel links', () => {
    expect(normalizeLinkHref(' https://a.vn ')).toBe('https://a.vn')
    expect(normalizeLinkHref('mailto:a@b.vn')).toBe('mailto:a@b.vn')
    expect(normalizeLinkHref('tel:1900')).toBe('tel:1900')
  })

  it('prefixes bare domains with https', () => {
    expect(normalizeLinkHref('example.com/x')).toBe('https://example.com/x')
  })

  it('rejects dangerous or empty schemes', () => {
    expect(normalizeLinkHref('javascript:alert(1)')).toBe('')
    expect(normalizeLinkHref('data:text/html,x')).toBe('')
    expect(normalizeLinkHref('   ')).toBe('')
  })
})

describe('slugify', () => {
  it('strips Vietnamese diacritics and maps đ to d', () => {
    expect(slugify('Trầm cảm có phải là yếu đuối?')).toBe('tram-cam-co-phai-la-yeu-duoi')
    expect(slugify('Đừng Đợi Đến Khi Muộn')).toBe('dung-doi-den-khi-muon')
  })

  it('collapses symbols and trims dashes', () => {
    expect(slugify('  --CBT & Lo âu!! ')).toBe('cbt-lo-au')
  })

  it('returns empty string for empty or non-latin-only input', () => {
    expect(slugify('')).toBe('')
    expect(slugify(undefined)).toBe('')
    expect(slugify('???')).toBe('')
  })

  it('caps length without leaving a trailing dash', () => {
    const slug = slugify('a '.repeat(100))
    expect(slug.length).toBeLessThanOrEqual(80)
    expect(slug.endsWith('-')).toBe(false)
  })
})

describe('buildSlugOptions', () => {
  it('suggests title, category-title and title-year', () => {
    expect(buildSlugOptions({ title: 'Giấc ngủ tốt', category: 'Mất ngủ', year: 2026 })).toEqual([
      'giac-ngu-tot',
      'mat-ngu-giac-ngu-tot',
      'giac-ngu-tot-2026',
    ])
  })

  it('keeps the current slug first and de-duplicates', () => {
    const options = buildSlugOptions({
      title: 'Giấc ngủ tốt',
      category: 'CBT',
      year: 2026,
      current: 'art-001',
    })
    expect(options[0]).toBe('art-001')
    expect(new Set(options).size).toBe(options.length)
  })

  it('returns only the current slug when there is no title', () => {
    expect(buildSlugOptions({ title: '', current: 'art-001' })).toEqual(['art-001'])
    expect(buildSlugOptions({})).toEqual([])
  })
})

describe('buildReadTimeOptions', () => {
  it('returns sorted presets', () => {
    const options = buildReadTimeOptions(5)
    expect(options).toEqual([...options].sort((a, b) => a - b))
    expect(options).toContain(5)
  })

  it('adds a legacy value that is not a preset', () => {
    expect(buildReadTimeOptions(8)).toContain(8)
  })

  it('ignores invalid values', () => {
    expect(buildReadTimeOptions('abc')).not.toContain(NaN)
    expect(buildReadTimeOptions(999)).not.toContain(999)
  })
})

describe('estimateReadTime / htmlToPlainText', () => {
  it('ignores tags and entities', () => {
    expect(htmlToPlainText('<p>Xin&nbsp;chào <b>bạn</b></p>')).toBe('Xin chào bạn')
  })

  it('is at least 1 minute, and scales with word count', () => {
    expect(estimateReadTime('')).toBe(1)
    expect(estimateReadTime(`<p>${'từ '.repeat(450)}</p>`)).toBe(3)
  })

  it('never exceeds the server limit of 120 minutes', () => {
    expect(estimateReadTime('từ '.repeat(100_000))).toBe(120)
  })
})

describe('sanitizeArticleHtml', () => {
  it('returns empty string for empty input', () => {
    expect(sanitizeArticleHtml(null)).toBe('')
    expect(sanitizeArticleHtml('')).toBe('')
  })

  it('keeps rich-text formatting, tables and colours', () => {
    const html =
      '<h2>Tiêu đề</h2><p style="text-align: center"><strong>đậm</strong> <span style="color: #dc2626">đỏ</span></p>' +
      '<table><tbody><tr><td>a</td></tr></tbody></table>'
    const out = sanitizeArticleHtml(html)
    expect(out).toContain('<h2>')
    expect(out).toContain('<strong>')
    expect(out).toContain('color: #dc2626')
    expect(out).toContain('<table>')
  })

  it('removes scripts, event handlers and javascript: URLs', () => {
    const out = sanitizeArticleHtml(
      '<p onclick="alert(1)">x</p><script>alert(2)</script>' +
        '<a href="javascript:alert(3)">l</a><img src="x" onerror="alert(4)">',
    )
    expect(out).not.toMatch(/script/i)
    expect(out).not.toMatch(/onclick|onerror/i)
    expect(out).not.toMatch(/javascript:/i)
  })

  it('drops style attributes that load remote resources', () => {
    const out = sanitizeArticleHtml('<p style="background:url(https://evil.test/p.png)">x</p>')
    expect(out).not.toContain('evil.test')
  })

  it('adds rel=noopener to links opened in a new tab', () => {
    const out = sanitizeArticleHtml('<a href="https://example.com" target="_blank">l</a>')
    expect(out).toContain('rel="noopener noreferrer"')
  })
})
