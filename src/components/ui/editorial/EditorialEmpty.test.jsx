import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialEmpty } from './EditorialEmpty'

describe('EditorialEmpty', () => {
  it('render <p> text-slate-400 text-center', () => {
    const html = renderToStaticMarkup(<EditorialEmpty message="Chưa có dữ liệu." />)
    expect(html).toMatch(/<p[^>]*>/)
    expect(html).toContain('text-slate-400')
    expect(html).toContain('text-center')
    expect(html).toContain('py-10')
  })

  it('render message cung cấp', () => {
    const html = renderToStaticMarkup(<EditorialEmpty message="Không có kết quả." />)
    expect(html).toContain('Không có kết quả.')
  })

  it('optional eyebrow rendering uppercase tracking-[0.18em]', () => {
    const html = renderToStaticMarkup(
      <EditorialEmpty eyebrow="Mới." message="t" />,
    )
    expect(html).toContain('Mới.')
    expect(html).toContain('uppercase')
    expect(html).toContain('tracking-[0.18em]')
  })

  it('cta slot render khi có', () => {
    const html = renderToStaticMarkup(
      <EditorialEmpty
        message="t"
        cta={<a data-testid="cta" href="/x">Xem thêm</a>}
      />,
    )
    expect(html).toContain('data-testid="cta"')
    expect(html).toContain('href="/x"')
  })

  it('chấp nhận className để override vị trí (vd. không py-10)', () => {
    const html = renderToStaticMarkup(
      <EditorialEmpty message="t" className="py-4" />,
    )
    expect(html).toContain('py-4')
  })
})
