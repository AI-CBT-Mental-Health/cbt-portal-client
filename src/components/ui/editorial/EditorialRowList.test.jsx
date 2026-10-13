import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialRowList } from './EditorialRowList'

describe('EditorialRowList', () => {
  it('render <ol> divide-y divide-slate-200', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <li data-testid="r">1</li>
      </EditorialRowList>,
    )
    expect(html).toContain('<ol')
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-200')
  })

  it('children render đầy đủ, mỗi child là 1 row', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <li data-testid="r1">A</li>
        <li data-testid="r2">B</li>
      </EditorialRowList>,
    )
    expect(html).toContain('data-testid="r1"')
    expect(html).toContain('data-testid="r2"')
    expect(html).toContain('A')
    expect(html).toContain('B')
  })

  it('as="ul" đổi tag', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList as="ul">
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).toMatch(/<ul[^>]*>/)
    expect(html).not.toMatch(/<ol[^>]*>/)
  })

  it('divideColor="rose" đổi màu divider rose-200', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList divideColor="rose">
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).toContain('divide-rose-200')
  })

  it('animationDelay áp dụng per-row stagger khi stagger=true', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList stagger={100} increment={50}>
        <li>x1</li>
        <li>x2</li>
        <li>x3</li>
      </EditorialRowList>,
    )
    // Các <li> sẽ có style="animation-delay:<n>ms"
    expect(html).toMatch(/animation-delay:100ms/)
    expect(html).toMatch(/animation-delay:150ms/)
    expect(html).toMatch(/animation-delay:200ms/)
  })

  it('chấp nhận className từ caller', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList className="mt-6">
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).toContain('mt-6')
  })
})
