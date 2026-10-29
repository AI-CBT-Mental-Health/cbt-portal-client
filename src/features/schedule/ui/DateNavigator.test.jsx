import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { DateNavigator } from './DateNavigator'

function render(el) {
  return renderToString(el)
}

vi.mock('@/components/ui', () => ({
  Button: ({ children, ...props }) => <button {...props}>{children}</button>,
}))

describe('DateNavigator — editorial style', () => {
  const props = {
    label: 'Tuần 12 — 18/10/2026',
    onPrev: () => {},
    onNext: () => {},
    onToday: () => {},
    view: 'week',
    onViewChange: () => {},
  }

  it('view switcher: editorial underline tab strip (không rounded box bg-white)', () => {
    const html = render(<DateNavigator {...props} />)
    // Không rounded box wrapper
    expect(html).not.toMatch(/rounded-md border border-\[var\(--color-border\)\] bg-white/)
    // Không bg-brand-500 text-white (cũ — heavy active)
    expect(html).not.toContain('bg-brand-500 text-white')
  })

  it('active view: underline border-b-2 slate-900 + text-slate-900', () => {
    const html = render(<DateNavigator {...props} />)
    // Tuần (active) có border-b-2 slate-900
    expect(html).toMatch(/border-b-2/)
  })

  it('inactive view: border-transparent + text-slate-400', () => {
    const html = render(<DateNavigator {...props} />)
    // Có ít nhất 1 view inactive (Tháng/Ngày/Danh sách)
    expect(html).toMatch(/border-transparent/)
  })

  it('label dùng font hệ thống (không serif)', () => {
    const html = render(<DateNavigator {...props} />)
    expect(html).not.toContain('var(--font-serif)')
  })

  it('4 view buttons: Tháng / Tuần / Ngày / Danh sách', () => {
    const html = render(<DateNavigator {...props} />)
    expect(html).toContain('Tháng')
    expect(html).toContain('Tuần')
    expect(html).toContain('Ngày')
    expect(html).toContain('Danh sách')
  })

  it('nút "Hôm nay" outline (giữ)', () => {
    const html = render(<DateNavigator {...props} />)
    expect(html).toContain('Hôm nay')
  })
})
