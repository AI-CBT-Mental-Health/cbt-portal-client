import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialTabBar } from './EditorialTabBar'

const tabs = [
  { id: 'a', label: 'Của tôi' },
  { id: 'b', label: 'Bệnh nhân chờ' },
]

describe('EditorialTabBar (segmented control)', () => {
  it('render track dạng capsule xám', () => {
    const html = renderToString(<EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />)
    expect(html).toMatch(/<nav[^>]*overflow-x-auto[^>]*border-b[^>]*border-slate-200/)
  })

  it('render một shadcn Button cho mỗi segment', () => {
    const html = renderToString(<EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />)
    expect(html).toContain('Của tôi')
    expect(html).toContain('Bệnh nhân chờ')
    expect(html.match(/<button/g)?.length).toBe(2)
    expect(html).toContain('active:scale-100')
  })

  it('segment đang chọn là pill trắng nổi + aria-pressed', () => {
    const html = renderToString(<EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />)
    expect(html).toMatch(/<button[^>]*border-brand-700[^>]*aria-pressed="true"[^>]*>Của tôi/)
    expect(html).toMatch(/<button[^>]*aria-pressed="false"[^>]*>Bệnh nhân chờ/)
  })

  it('segment không chọn dùng text-slate-600 (slate-400 không đạt AA)', () => {
    const html = renderToString(<EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />)
    expect(html).toContain('text-slate-600')
    expect(html).not.toContain('text-slate-400')
  })

  it('counter slot render với count + suffix', () => {
    const html = renderToString(
      <EditorialTabBar
        tabs={tabs}
        active="a"
        onChange={() => {}}
        counter={{ count: 12, suffix: 'mục' }}
      />,
    )
    expect(html).toContain('12')
    expect(html).toContain('mục')
    expect(html).toContain('tabular-nums')
  })

  it('chấp nhận className từ caller', () => {
    const html = renderToString(
      <EditorialTabBar tabs={tabs} active="a" onChange={() => {}} className="mb-8" />,
    )
    expect(html).toContain('mb-8')
  })
})
