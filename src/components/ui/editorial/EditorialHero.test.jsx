import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialHero } from './EditorialHero'

/**
 * Rút thuộc tính đầu tiên từ markup tĩnh của thẻ <section>.
 */
function renderAttrs(element) {
  const html = renderToStaticMarkup(element)
  const [, attrs = ''] = html.match(/^<section([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('EditorialHero', () => {
  it('render section với class ed-rise', () => {
    const attrs = renderAttrs(
      <EditorialHero eyebrow="Một." title="Chào bạn" />,
    )
    expect(attrs.class).toContain('ed-rise')
  })

  it('render eyebrow uppercase tracking-wide text-slate-500', () => {
    const html = renderToStaticMarkup(<EditorialHero eyebrow="Một." title="x" />)
    // Tìm thẻ chứa eyebrow
    expect(html).toContain('Một.')
    expect(html).toContain('uppercase')
    expect(html).toContain('tracking-[0.18em]')
    expect(html).toContain('text-slate-500')
  })

  it('render title serif 44px với tracking[-0.02em] từ var(--font-serif)', () => {
    const html = renderToStaticMarkup(
      <EditorialHero eyebrow="e" title="Xin chào bạn" />,
    )
    expect(html).toMatch(/font-medium leading-\[1\.05\] tracking-\[-0\.02em\]/)
    expect(html).toContain('var(--font-serif)')
    expect(html).toContain('Xin chào bạn')
  })

  it('render emphasis word với gradient italic khi có em prop', () => {
    const html = renderToStaticMarkup(
      <EditorialHero eyebrow="e" title="Đường đi" em="của bạn" />,
    )
    expect(html).toContain('của bạn')
    expect(html).toContain('<em')
    expect(html).toContain('italic')
    expect(html).toContain('bg-clip-text')
    expect(html).toContain('bg-gradient-to-r')
    expect(html).toMatch(/from-brand-\d+ to-emerald-\d+/)
  })

  it('không render <em> khi không có em prop', () => {
    const html = renderToStaticMarkup(<EditorialHero eyebrow="e" title="Xin chào" />)
    expect(html).not.toContain('<em')
  })

  it('render description dưới title với text-slate-600', () => {
    const html = renderToStaticMarkup(
      <EditorialHero eyebrow="e" title="t" description="Mô tả phụ." />,
    )
    expect(html).toContain('Mô tả phụ.')
    expect(html).toContain('text-slate-600')
  })

  it('render CTA inline-link underline khi có cta', () => {
    const html = renderToStaticMarkup(
      <EditorialHero
        eyebrow="e"
        title="t"
        cta={{ label: 'Hôm nay →', href: '/therapist/dashboard' }}
      />,
    )
    // Link stroke-only arrow với underline
    expect(html).toContain('Hôm nay')
    expect(html).toContain('border-b-2')
    expect(html).toContain('href="/therapist/dashboard"')
    expect(html).toContain('<svg')
  })

  it('chấp nhận className từ caller', () => {
    const attrs = renderAttrs(
      <EditorialHero eyebrow="e" title="t" className="mt-12 pb-8" />,
    )
    expect(attrs.class).toContain('mt-12')
    expect(attrs.class).toContain('pb-8')
  })

  it('giới hạn max-w-4xl để hero gọn editorial', () => {
    const attrs = renderAttrs(<EditorialHero eyebrow="e" title="t" />)
    expect(attrs.class).toContain('mx-auto')
    expect(attrs.class).toContain('max-w-4xl')
  })
})
