import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useGridColumns } from './useGridColumns'
import { useMediaQuery } from './useMediaQuery'

/**
 * Test cho hook đọc media query — nền tảng để `ScrollView` biết số cột của
 * grid ở breakpoint hiện tại (để chia trang theo HÀNG, không cắt đôi hàng).
 */

/** Ngưỡng viewport hiện tại (px) của mock. */
let currentWidth = 0

/** Listener đã đăng ký — dùng chung cho mọi lần mock (để đổi viewport vẫn
 *  báo được cho hook đang subscribe). */
const listeners = new Set()

const originalMatchMedia = window.matchMedia

/**
 * Mock `window.matchMedia` theo ngưỡng rộng (px) và cho phép đổi viewport.
 *
 * @param {number} width — bề rộng viewport giả lập
 */
function mockMatchMedia(width) {
  currentWidth = width
  window.matchMedia = vi.fn((query) => {
    const match = /min-width:\s*(\d+)px/.exec(query)
    const min = match ? Number(match[1]) : 0
    return {
      get matches() {
        return currentWidth >= min
      },
      media: query,
      onchange: null,
      addEventListener: (_event, handler) => listeners.add(handler),
      removeEventListener: (_event, handler) => listeners.delete(handler),
      addListener: (handler) => listeners.add(handler),
      removeListener: (handler) => listeners.delete(handler),
      dispatchEvent: vi.fn(),
    }
  })
}

/** Đổi viewport và báo cho các hook đang subscribe. */
function setViewportWidth(width) {
  currentWidth = width
  act(() => {
    for (const handler of listeners) handler({ matches: width })
  })
}

afterEach(() => {
  window.matchMedia = originalMatchMedia
  listeners.clear()
})

describe('useMediaQuery', () => {
  it('trả về true khi viewport đạt ngưỡng min-width', () => {
    mockMatchMedia(1200)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(true)
  })

  it('trả về false khi viewport dưới ngưỡng', () => {
    mockMatchMedia(500)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(false)
  })

  it('cập nhật khi viewport đổi (đổi breakpoint → đổi số cột)', () => {
    mockMatchMedia(500)
    const { result } = renderHook(() => useMediaQuery('(min-width: 1024px)'))
    expect(result.current).toBe(false)

    setViewportWidth(1200)
    expect(result.current).toBe(true)
  })
})

describe('useGridColumns — số cột hiệu lực theo breakpoint', () => {
  it('lg → lấy số cột của breakpoint lg', () => {
    mockMatchMedia(1280)
    const { result } = renderHook(() => useGridColumns({ sm: 1, md: 2, lg: 3 }))
    expect(result.current).toBe(3)
  })

  it('md → lấy số cột của breakpoint md', () => {
    mockMatchMedia(800)
    const { result } = renderHook(() => useGridColumns({ sm: 1, md: 2, lg: 3 }))
    expect(result.current).toBe(2)
  })

  it('dưới sm → 1 cột', () => {
    mockMatchMedia(400)
    const { result } = renderHook(() => useGridColumns({ sm: 1, md: 2, lg: 3 }))
    expect(result.current).toBe(1)
  })

  it('thiếu cấu hình → mặc định 1 cột (không bao giờ 0 cột)', () => {
    mockMatchMedia(1280)
    const { result } = renderHook(() => useGridColumns({}))
    expect(result.current).toBe(1)
  })

  it('giá trị không hợp lệ → rơi về 1 cột', () => {
    mockMatchMedia(1280)
    const { result } = renderHook(() => useGridColumns({ sm: 0, md: Number.NaN, lg: -2 }))
    expect(result.current).toBe(1)
  })

  it('đổi breakpoint → số cột đổi theo', () => {
    mockMatchMedia(400)
    const { result } = renderHook(() => useGridColumns({ sm: 1, md: 2, lg: 3 }))
    expect(result.current).toBe(1)

    setViewportWidth(1280)
    expect(result.current).toBe(3)
  })
})
