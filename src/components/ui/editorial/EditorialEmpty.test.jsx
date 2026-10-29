import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialEmpty } from './EditorialEmpty'

describe('EditorialEmpty', () => {
  it('render <p> text-slate-500 text-center (slate-400 không đạt AA)', () => {
    const html = renderToStaticMarkup(<EditorialEmpty message="Chưa có dữ liệu." />)
    expect(html).toMatch(/<p[^>]*>/)
    expect(html).toContain('text-slate-500')
    expect(html).not.toContain('text-slate-400')
    expect(html).toContain('text-center')
    expect(html).toContain('py-10')
  })

  it('render message cung cấp', () => {
    const html = renderToStaticMarkup(<EditorialEmpty message="Không có kết quả." />)
    expect(html).toContain('Không có kết quả.')
  })

  it('optional eyebrow render chữ thường semibold', () => {
    const html = renderToStaticMarkup(
      <EditorialEmpty eyebrow="Mới" message="t" />,
    )
    expect(html).toContain('Mới')
    expect(html).toContain('font-semibold')
    expect(html).not.toContain('uppercase')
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
