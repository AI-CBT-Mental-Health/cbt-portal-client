import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { DateNavigator } from './DateNavigator'

const props = {
  onPrev: () => {},
  onNext: () => {},
  onToday: () => {},
  view: 'week',
  onViewChange: () => {},
}

describe('DateNavigator — Apple Calendar toolbar', () => {
  it('view switcher là segmented control (track xám, segment chọn nền trắng)', () => {
    const html = renderToString(<DateNavigator {...props} />)
    expect(html).toContain('bg-slate-900/[0.05]')
    expect(html).toMatch(/aria-pressed="true"[^>]*>Tuần</)
    expect(html).not.toContain('border-b-2')
  })

  it('4 view: Tháng / Tuần / Ngày / Danh sách', () => {
    const html = renderToString(<DateNavigator {...props} />)
    for (const label of ['Tháng', 'Tuần', 'Ngày', 'Danh sách']) expect(html).toContain(label)
  })

  it('prev/next có aria-label và nút "Hôm nay"', () => {
    const html = renderToString(<DateNavigator {...props} />)
    expect(html).toContain('aria-label="Trước"')
    expect(html).toContain('aria-label="Sau"')
    expect(html).toContain('Hôm nay')
  })

  it('ẩn prev/next ở view danh sách (danh sách không theo khoảng ngày)', () => {
    const html = renderToString(<DateNavigator {...props} view="list" />)
    expect(html).not.toContain('aria-label="Trước"')
  })
})
