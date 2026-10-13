import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialSection } from './EditorialSection'

function renderAttrs(element) {
  const html = renderToStaticMarkup(element)
  const [, attrs = ''] = html.match(/^<section([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('EditorialSection', () => {
  it('render section có class ed-rise và divider border-b border-slate-200', () => {
    const attrs = renderAttrs(<EditorialSection title="Theo dõi" />)
    expect(attrs.class).toContain('ed-rise')
    expect(attrs.class).toContain('border-slate-200')
    expect(attrs.class).toContain('border-b')
  })

  it('render eyebrow uppercase tracking-[0.2em] nếu có', () => {
    const html = renderToStaticMarkup(
      <EditorialSection eyebrow="Hai." title="Theo dõi" />,
    )
    expect(html).toContain('Hai.')
    expect(html).toContain('uppercase')
    expect(html).toContain('tracking-[0.2em]')
  })

  it('render h2 serif 28px tracking-[-0.015em]', () => {
    const html = renderToStaticMarkup(<EditorialSection title="Theo dõi" />)
    expect(html).toContain('<h2')
    expect(html).toMatch(/text-\[28px\]/)
    expect(html).toContain('var(--font-serif)')
    expect(html).toMatch(/tracking-\[-0\.015em\]/)
    expect(html).toContain('Theo dõi')
  })

  it('render description text-slate-600 dưới title', () => {
    const html = renderToStaticMarkup(
      <EditorialSection title="t" description="Mô tả." />,
    )
    expect(html).toContain('Mô tả.')
    expect(html).toContain('text-slate-600')
  })

  it('render right-aligned action (meta slot) khi có', () => {
    const html = renderToStaticMarkup(
      <EditorialSection title="t" meta={<span data-testid="meta">M</span>} />,
    )
    // meta xuất hiện trong DOM
    expect(html).toContain('data-testid="meta"')
  })

  it('animationDelay được apply qua style', () => {
    const html = renderToStaticMarkup(
      <EditorialSection title="t" animationDelay={120} />,
    )
    expect(html).toMatch(/animation-delay:120ms/)
  })

  it('chấp nhận className từ caller (vd mt-16)', () => {
    const attrs = renderAttrs(
      <EditorialSection title="t" className="mt-16" />,
    )
    expect(attrs.class).toContain('mt-16')
  })

  it('render children trong wrapper dưới header', () => {
    const html = renderToStaticMarkup(
      <EditorialSection title="t">
        <p data-testid="child">Nội dung con</p>
      </EditorialSection>,
    )
    expect(html).toContain('data-testid="child"')
    expect(html).toContain('Nội dung con')
  })
})
