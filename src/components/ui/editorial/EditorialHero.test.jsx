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

  it('render eyebrow chữ thường màu thương hiệu (không uppercase)', () => {
    const html = renderToStaticMarkup(<EditorialHero eyebrow="Hôm nay" title="x" />)
    expect(html).toContain('Hôm nay')
    expect(html).toContain('text-brand-700')
    expect(html).not.toContain('uppercase')
  })

  it('render title sans bold với tracking âm', () => {
    const html = renderToStaticMarkup(
      <EditorialHero eyebrow="e" title="Xin chào bạn" />,
    )
    expect(html).toMatch(/<h1[^>]*text-2xl[^>]*font-semibold[^>]*tracking-tight/)
    expect(html).not.toContain('var(--font-serif)')
    expect(html).toContain('Xin chào bạn')
  })

  it('render emphasis word bằng màu thương hiệu đặc, không gradient/italic', () => {
    const html = renderToStaticMarkup(
      <EditorialHero eyebrow="e" title="Đường đi" em="của bạn" />,
    )
    expect(html).toContain('của bạn')
    expect(html).toMatch(/<em[^>]*not-italic[^>]*text-brand-600/)
    expect(html).not.toContain('bg-clip-text')
    expect(html).not.toContain('bg-gradient-to-r')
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

  it('render CTA dạng nút pill đặc, có phản hồi khi nhấn', () => {
    const html = renderToStaticMarkup(
      <EditorialHero
        eyebrow="e"
        title="t"
        cta={{ label: 'Hôm nay →', href: '/therapist/dashboard' }}
      />,
    )
    expect(html).toContain('Hôm nay')
    expect(html).toContain('bg-brand-600')
    expect(html).toContain('rounded-full')
    expect(html).toContain('active:scale-[0.97]')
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
