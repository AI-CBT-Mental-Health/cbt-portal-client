import { render, screen } from '@testing-library/react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ScrollRegion } from './ScrollRegion'

function renderAttrs(element) {
  const html = renderToStaticMarkup(element)
  const [, attrs = ''] = html.match(/^<div([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('ScrollRegion — editorial style', () => {
  it('cuộn tới lịch hẹn đầu tiên và không đặt lại khi render cùng ngày', () => {
    const content = (
      <div data-calendar-event style={{ top: '720px' }}>
        Buổi hẹn 18:00
      </div>
    )
    const { rerender } = render(<ScrollRegion scrollToEventsKey="week-1">{content}</ScrollRegion>)
    const region = screen.getByRole('region')
    expect(region.scrollTop).toBe(660)
    region.scrollTop = 300
    rerender(<ScrollRegion scrollToEventsKey="week-1">{content}</ScrollRegion>)
    expect(region.scrollTop).toBe(300)
    rerender(<ScrollRegion scrollToEventsKey="week-2">{content}</ScrollRegion>)
    expect(region.scrollTop).toBe(660)
  })

  it('ẩn thanh cuộn mặc định', () => {
    const attrs = renderAttrs(<ScrollRegion>Nội dung</ScrollRegion>)
    expect(attrs.class).toContain('scrollbar-hide')
  })

  it('vẫn cuộn được (overflow-auto + overscroll-contain) khi đã ẩn thanh', () => {
    const attrs = renderAttrs(<ScrollRegion>Nội dung</ScrollRegion>)
    expect(attrs.class).toContain('overflow-auto')
    expect(attrs.class).toContain('overscroll-contain')
  })

  it('bỏ ẩn thanh cuộn khi hideScrollbar=false', () => {
    const attrs = renderAttrs(<ScrollRegion hideScrollbar={false}>Nội dung</ScrollRegion>)
    expect(attrs.class).not.toContain('scrollbar-hide')
    expect(attrs.class).toContain('overflow-auto')
  })

  it('giữ a11y: role=region, aria-label, tabIndex=0 (cuộn bằng bàn phím)', () => {
    const attrs = renderAttrs(<ScrollRegion>Nội dung</ScrollRegion>)
    expect(attrs.role).toBe('region')
    expect(attrs.tabindex).toBe('0')
    expect(attrs['aria-label']).toBe('Khu vực xem lịch')
  })

  it('cho phép ghi đè aria-label', () => {
    const attrs = renderAttrs(<ScrollRegion ariaLabel="Lịch tuần">x</ScrollRegion>)
    expect(attrs['aria-label']).toBe('Lịch tuần')
  })

  it('dùng maxHeight mặc định bám theo viewport', () => {
    const attrs = renderAttrs(<ScrollRegion>x</ScrollRegion>)
    expect(attrs.class).toContain('max-h-[calc(100vh-20rem)]')
  })

  it('nhận maxHeight tùy chỉnh', () => {
    const attrs = renderAttrs(<ScrollRegion maxHeight="max-h-[calc(100vh-21rem)]">x</ScrollRegion>)
    expect(attrs.class).toContain('max-h-[calc(100vh-21rem)]')
    expect(attrs.class).not.toContain('max-h-[calc(100vh-20rem)]')
  })

  it('nối thêm className của caller', () => {
    const attrs = renderAttrs(<ScrollRegion className="bg-transparent">x</ScrollRegion>)
    expect(attrs.class).toContain('bg-transparent')
  })

  it('giữ cuộn khi bề mặt ngoài có overflow-hidden', () => {
    const attrs = renderAttrs(
      <ScrollRegion className="cbt-surface overflow-hidden">Lịch tuần</ScrollRegion>,
    )
    expect(attrs.class).toContain('overflow-auto')
    expect(attrs.class).not.toContain('overflow-hidden')
  })

  it('render children', () => {
    const html = renderToStaticMarkup(<ScrollRegion>Buổi 3</ScrollRegion>)
    expect(html).toContain('Buổi 3')
  })

  // ── EDITORIAL: bỏ box nặng ──────────────────────────────────────────────
  it('EDITORIAL: bỏ rounded-lg (không card box)', () => {
    const attrs = renderAttrs(<ScrollRegion>x</ScrollRegion>)
    expect(attrs.class).not.toContain('rounded-lg')
  })

  it('EDITORIAL: bỏ bg-[var(--color-surface)] (trong suốt, để view con tự bo)', () => {
    const attrs = renderAttrs(<ScrollRegion>x</ScrollRegion>)
    expect(attrs.class).not.toContain('bg-[var(--color-surface)]')
  })

  it('không tự vẽ viền: bề mặt bao ngoài (cbt-surface) lo phần ranh giới', () => {
    const attrs = renderAttrs(<ScrollRegion>x</ScrollRegion>)
    expect(attrs.class).not.toMatch(/\bborder/)
  })
})
