import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { HotlineList, PrimaryHotline } from './PrimaryHotline'

const strip = (html) => html.replace(/<!--.*?-->/g, '')

const EMERGENCY = {
  id: 'er-115',
  name: 'Cấp cứu y tế',
  phone: '115',
  type: 'emergency',
  availability: '24/7',
  description: 'Gọi khi có nguy hiểm đến tính mạng.',
}

describe('PrimaryHotline', () => {
  it('số điện thoại là con số lớn nhất và cả khối là link gọi', () => {
    const html = strip(renderToString(<PrimaryHotline hotline={EMERGENCY} />))
    expect(html).toContain('href="tel:115"')
    expect(html).toMatch(/text-7xl[^>]*>115</)
    expect(html).toContain('Cấp cứu y tế')
    expect(html).toContain('Cấp cứu · 24/7')
  })

  it('luôn có lối gọi 115 khi chưa có dữ liệu hotline', () => {
    const html = strip(renderToString(<PrimaryHotline hotline={null} />))
    expect(html).toContain('href="tel:115"')
  })

  it('đang tải thì đánh dấu aria-busy nhưng vẫn giữ số 115', () => {
    const html = strip(renderToString(<PrimaryHotline hotline={null} isLoading />))
    expect(html).toContain('aria-busy="true"')
    expect(html).toContain('href="tel:115"')
  })

  it('số điện thoại rác không tạo link gọi', () => {
    const html = strip(
      renderToString(<PrimaryHotline hotline={{ ...EMERGENCY, phone: 'liên hệ sau' }} />),
    )
    expect(html).not.toContain('href="tel:')
  })
})

describe('HotlineList', () => {
  it('không render gì khi không còn đường dây nào', () => {
    expect(renderToString(<HotlineList hotlines={[]} />)).toBe('')
  })

  it('mỗi đường dây là một link gọi trong list có role', () => {
    const html = strip(
      renderToString(
        <HotlineList
          hotlines={[
            {
              id: 'a',
              name: 'Đường dây A',
              phone: '1800 599 920',
              availability: '24/7',
              region: 'Toàn quốc',
            },
            { id: 'b', name: 'Đường dây B', phone: '111', availability: 'Theo giờ', region: '' },
          ]}
        />,
      ),
    )
    expect(html).toContain('role="list"')
    expect(html).toContain('href="tel:1800599920"')
    expect(html).toContain('href="tel:111"')
    expect(html).toContain('Toàn quốc')
  })
})
