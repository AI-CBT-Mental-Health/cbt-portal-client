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
    expect(attrs.class).toContain('border-slate-900/[0.06]')
    // default size 'md'
    expect(attrs.class).toContain('py-3.5')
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

  it('size="lg" sử dụng padding lớn hơn (py-5)', () => {
    const attrs = renderAttrs(
      <EditorialRow size="lg">
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).toContain('py-5')
  })

  it('interactive=true highlight nền khi hover và phản hồi ngay khi nhấn', () => {
    const attrs = renderAttrs(
      <EditorialRow interactive>
        <span>x</span>
      </EditorialRow>,
    )
    expect(attrs.class).toContain('hover:bg-slate-900/[0.035]')
    expect(attrs.class).toContain('active:bg-slate-900/[0.06]')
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
