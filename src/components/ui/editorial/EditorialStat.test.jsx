import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialStat } from './EditorialStat'

function renderAttrs(element) {
  const html = renderToStaticMarkup(element)
  // EditorialStat wrap <div className="text-center">. Match div đầu tiên
  const [, attrs = ''] = html.match(/^<div([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('EditorialStat', () => {
  it('render đúng giá trị number', () => {
    const html = renderToStaticMarkup(<EditorialStat value={42} />)
    expect(html).toContain('42')
  })

  it('value rendered serif 42px leading-none tabular-nums', () => {
    const html = renderToStaticMarkup(<EditorialStat value={7} />)
    expect(html).toContain('var(--font-serif)')
    expect(html).toMatch(/text-\[42px\]/)
    expect(html).toMatch(/leading-none/)
    expect(html).toContain('tabular-nums')
    expect(html).toMatch(/font-medium/)
  })

  it('caption uppercase tracking-[0.16em] text-slate-500', () => {
    const html = renderToStaticMarkup(
      <EditorialStat value={7} caption="Khách hàng" />,
    )
    expect(html).toContain('Khách hàng')
    expect(html).toContain('uppercase')
    expect(html).toContain('tracking-[0.16em]')
    expect(html).toContain('text-slate-500')
  })

  it('support suffix "/ 27" hiển thị sau value mờ hơn', () => {
    const html = renderToStaticMarkup(<EditorialStat value={12} suffix="/ 27" />)
    expect(html).toContain('/ 27')
    expect(html).toContain('text-slate-400')
  })

  it('severity color áp dụng qua style color', () => {
    const html = renderToStaticMarkup(
      <EditorialStat value={20} severity="severe" />,
    )
    // severe → #ef4444 (severityColor trả hex)
    expect(html).toMatch(/color:#ef4444/)
  })

  it('không severity thì color kế thừa từ parent (text-slate-900)', () => {
    const html = renderToStaticMarkup(<EditorialStat value={5} />)
    expect(html).toContain('text-slate-900')
    expect(html).not.toMatch(/style="color:/)
  })

  it('hỗ trợ placeholder "—" khi value null/undefined', () => {
    const html = renderToStaticMarkup(<EditorialStat value={null} />)
    expect(html).toContain('—')
    // khi null, màu muted
    expect(html).toContain('text-slate-300')
  })

  it('chấp nhận className từ caller', () => {
    const attrs = renderAttrs(
      <EditorialStat value={7} className="text-left" />,
    )
    expect(attrs.class).toContain('text-left')
  })
})
