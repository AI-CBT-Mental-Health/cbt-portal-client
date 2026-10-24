import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialRow } from './EditorialRow'

function renderAttrs(element) {
  const html = renderToString(element)
  const [, attrs = ''] = html.match(/^<div([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('EditorialRow', () => {
  it('render container border-b border-slate-200 + padding py-4/py-5/py-6', () => {
    const attrs = renderAttrs(
      <EditorialRow>
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).toContain('border-b')
    expect(attrs.class).toContain('border-slate-200')
    // default size 'md'
    expect(attrs.class).toMatch(/py-(4|5)/)
  })

  it('children render đầy đủ', () => {
    const html = renderToString(
      <EditorialRow>
        <span data-testid="left">L</span>
        <span data-testid="right">R</span>
      </EditorialRow>,
    )
    expect(html).toContain('data-testid="left"')
    expect(html).toContain('data-testid="right"')
  })

  it('size="lg" sử dụng padding lớn hơn (py-6)', () => {
    const attrs = renderAttrs(
      <EditorialRow size="lg">
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).toContain('py-6')
  })

  it('interactive=true thêm hover:border-brand-400 transition', () => {
    const attrs = renderAttrs(
      <EditorialRow interactive>
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).toContain('hover:border-brand-400')
    expect(attrs.class).toContain('transition')
  })

  it('khi có divider="none", không render border', () => {
    const attrs = renderAttrs(
      <EditorialRow divider="none">
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).not.toMatch(/border-b/)
  })

  it('as="li" render thẻ <li> thay vì <div>', () => {
    const html = renderToString(
      <EditorialRow as="li">
        <span>x</span>
      </EditorialRow>,
    )
    expect(html).toMatch(/^<li/)
    expect(html).not.toMatch(/^<div/)
  })
})
