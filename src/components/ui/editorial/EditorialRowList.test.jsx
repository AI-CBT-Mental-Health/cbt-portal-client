import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialRow } from './EditorialRow'
import { EditorialRowList } from './EditorialRowList'

describe('EditorialRowList', () => {
  it('render <ol> divide-y hairline', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <li data-testid="r">1</li>
      </EditorialRowList>,
    )
    expect(html).toContain('<ol')
    expect(html).toContain('divide-y')
    expect(html).toContain('divide-slate-900/[0.06]')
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

  it('divideColor="rose" đổi màu divider rose', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList divideColor="rose">
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).toContain('divide-rose-900/[0.08]')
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

  it('container có role="list" để giữ ngữ nghĩa danh sách (Tailwind preflight bỏ list-style)', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).toContain('role="list"')
  })

  it('EditorialRow bên trong được ép thành <li> để cấu trúc <ol><li> hợp lệ', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <EditorialRow>A</EditorialRow>
        <EditorialRow>B</EditorialRow>
      </EditorialRowList>,
    )
    // Mỗi row phải là <li>, không phải <div> — HTML không cho <ol> chứa <div>.
    expect(html).toMatch(/<li[^>]*>A<\/li>/)
    expect(html).toMatch(/<li[^>]*>B<\/li>/)
    expect(html).not.toMatch(/<div[^>]*>A<\/div>/)
  })

  it('không ép prop `as` lên thẻ DOM gốc (tránh React warning)', () => {
    const html = renderToStaticMarkup(
      <EditorialRowList>
        <li>x</li>
      </EditorialRowList>,
    )
    expect(html).not.toContain('as=')
  })

  it('EditorialRow bọc trong component riêng vẫn render <li> (context, không phụ thuộc cloneElement)', () => {
    // Row component do page tự định nghĩa — child trực tiếp của list KHÔNG
    // phải `EditorialRow` nên `cloneElement` không can thiệp được.
    function CustomRow({ label }) {
      return <EditorialRow>{label}</EditorialRow>
    }

    const html = renderToStaticMarkup(
      <EditorialRowList>
        <CustomRow label="A" />
        <CustomRow label="B" />
      </EditorialRowList>,
    )
    expect(html).toMatch(/<li[^>]*>A<\/li>/)
    expect(html).toMatch(/<li[^>]*>B<\/li>/)
    expect(html).not.toMatch(/<div[^>]*>A<\/div>/)
  })

  it('EditorialRow đứng ngoài list vẫn render <div> (không ép li sai chỗ)', () => {
    const html = renderToStaticMarkup(<EditorialRow>X</EditorialRow>)
    expect(html).toMatch(/^<div[^>]*>/)
    expect(html).not.toMatch(/^<li/)
  })
})
