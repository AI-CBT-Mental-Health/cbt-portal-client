/**
 * @file ScrollRegion.test.jsx — unit tests cho vùng cuộn của lịch.
 * Mục tiêu: bảo đảm thanh cuộn được ẩn (mặc định) nhưng vùng vẫn cuộn được
 * bằng chuột/bàn phím, và vẫn opt-out được khi cần.
 *
 * Render tĩnh bằng `react-dom/server` — không cần @testing-library vì
 * component không có state/effect, chỉ cần xác nhận chuỗi class + a11y props.
 */

import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ScrollRegion } from './ScrollRegion'

/**
 * Rút thuộc tính đầu tiên từ markup tĩnh.
 * @param {import('react').ReactElement} element
 * @returns {Record<string, string>}
 */
function renderAttrs(element) {
  const html = renderToStaticMarkup(element)
  const [, attrs = ''] = html.match(/^<div([^>]*)>/) ?? []
  return Object.fromEntries(
    [...attrs.matchAll(/([a-zA-Z-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v]),
  )
}

describe('ScrollRegion', () => {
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
    const attrs = renderAttrs(
      <ScrollRegion hideScrollbar={false}>Nội dung</ScrollRegion>,
    )
    expect(attrs.class).not.toContain('scrollbar-hide')
    // Vẫn phải cuộn được — chỉ là hiện thanh.
    expect(attrs.class).toContain('overflow-auto')
  })

  it('giữ a11y: role=region, aria-label, tabIndex=0 (cuộn bằng bàn phím)', () => {
    const attrs = renderAttrs(<ScrollRegion>Nội dung</ScrollRegion>)
    expect(attrs.role).toBe('region')
    expect(attrs.tabindex).toBe('0')
    expect(attrs['aria-label']).toBe('Khu vực xem lịch')
  })

  it('cho phép ghi đè aria-label', () => {
    const attrs = renderAttrs(<ScrollRegion ariaLabel="Khu vực riêng">x</ScrollRegion>)
    expect(attrs['aria-label']).toBe('Khu vực riêng')
  })

  it('dùng maxHeight mặc định bám theo viewport', () => {
    const attrs = renderAttrs(<ScrollRegion>x</ScrollRegion>)
    expect(attrs.class).toContain('max-h-[calc(100vh-20rem)]')
  })

  it('nhận maxHeight tùy chỉnh (không còn giá trị mặc định)', () => {
    const attrs = renderAttrs(
      <ScrollRegion maxHeight="max-h-[calc(100vh-21rem)]">x</ScrollRegion>,
    )
    expect(attrs.class).toContain('max-h-[calc(100vh-21rem)]')
    expect(attrs.class).not.toContain('max-h-[calc(100vh-20rem)]')
  })

  it('nối thêm className của caller', () => {
    const attrs = renderAttrs(<ScrollRegion className="bg-white">x</ScrollRegion>)
    expect(attrs.class).toContain('bg-white')
    expect(attrs.class).toContain('scrollbar-hide')
  })

  it('render children', () => {
    const html = renderToStaticMarkup(<ScrollRegion>Buổi 3</ScrollRegion>)
    expect(html).toContain('Buổi 3')
  })
})
