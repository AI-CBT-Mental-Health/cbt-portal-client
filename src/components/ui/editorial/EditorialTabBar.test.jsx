import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { EditorialTabBar } from './EditorialTabBar'

const tabs = [
  { id: 'a', label: 'Của tôi' },
  { id: 'b', label: 'Bệnh nhân chờ' },
]

describe('EditorialTabBar', () => {
  it('render container có border-b border-slate-200', () => {
    const html = renderToString(
      <EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />,
    )
    // Lấy root div
    const [, attrs = ''] = html.match(/^<div([^>]*)>/) ?? []
    expect(attrs).toContain('border-b')
    expect(attrs).toContain('border-slate-200')
  })

  it('render button cho mỗi tab', () => {
    const html = renderToString(
      <EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />,
    )
    expect(html).toContain('Của tôi')
    expect(html).toContain('Bệnh nhân chờ')
    // 2 button
    const matches = html.match(/<button/g)
    expect(matches?.length).toBeGreaterThanOrEqual(2)
  })

  it('tab active có underline + text-slate-900', () => {
    const html = renderToString(
      <EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />,
    )
    // Underline là span absolute bg-slate-900, không phải border-b-2 trên button
    expect(html).toMatch(/<span[^>]*bg-slate-900[^>]*>/)
    expect(html).toContain('text-slate-900')
  })

  it('tab không active có text-slate-500 (slate-400 không đạt AA)', () => {
    const html = renderToString(
      <EditorialTabBar tabs={tabs} active="a" onChange={() => {}} />,
    )
    expect(html).toContain('text-slate-500')
    expect(html).not.toContain('text-slate-400')
    expect(html).toContain('Của tôi')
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
      <EditorialTabBar
        tabs={tabs}
        active="a"
        onChange={() => {}}
        className="mb-8"
      />,
    )
    expect(html).toContain('mb-8')
  })
})
