import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialCallout } from './EditorialCallout'

function renderAttrs(element) {
  const html = renderToString(element)
  const [, attrs = ''] = html.match(/^<aside([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('EditorialCallout', () => {
  it('render <aside> với tone="rose" → border-rose-200 bg-rose-50', () => {
    const attrs = renderAttrs(
      <EditorialCallout tone="rose" message="Đã từ chối vì giờ bận." />,
    )
    expect(attrs.class).toContain('border-rose-200')
    expect(attrs.class).toContain('bg-rose-50')
  })

  it('render message trong markup', () => {
    const html = renderToString(
      <EditorialCallout tone="rose" message="Lý do: lịch bận." />,
    )
    expect(html).toContain('Lý do: lịch bận.')
  })

  it('tone="amber" → border-amber-200 bg-amber-50', () => {
    const attrs = renderAttrs(
      <EditorialCallout tone="amber" message="Cảnh báo." />,
    )
    expect(attrs.class).toContain('border-amber-200')
    expect(attrs.class).toContain('bg-amber-50')
  })

  it('tone="slate" → border-slate-200 bg-slate-50', () => {
    const attrs = renderAttrs(
      <EditorialCallout tone="slate" message="Ghi chú." />,
    )
    expect(attrs.class).toContain('border-slate-200')
    expect(attrs.class).toContain('bg-slate-50')
  })

  it('label="Lý do từ chối" hiển thị chữ thường semibold (dấu tiếng Việt dễ đọc)', () => {
    const html = renderToString(
      <EditorialCallout tone="rose" message="x" label="Lý do từ chối" />,
    )
    expect(html).toContain('Lý do từ chối')
    expect(html).toContain('font-semibold')
    expect(html).not.toContain('uppercase')
  })

  it('chấp nhận className từ caller', () => {
    const attrs = renderAttrs(
      <EditorialCallout tone="rose" message="x" className="mt-2 ml-12" />,
    )
    expect(attrs.class).toContain('mt-2')
    expect(attrs.class).toContain('ml-12')
  })
})
