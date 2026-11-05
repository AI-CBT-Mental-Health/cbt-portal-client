import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { ScrollView } from './ScrollView'

/**
 * Test cho ScrollView — khung cuộn có phân trang bằng CSS Scroll Snap.
 *
 * Trọng tâm: xác nhận khác biệt cốt lõi với "khung cuộn thường"
 * (`max-h + overflow-y-auto`):
 *  1. Bật scroll snap dọc + mỗi trang có `snap-start`.
 *  2. Chiều cao CỐ ĐỊNH (`height`), không phải `max-h` — nếu `max-h` thì
 *     section bên ngoài phình theo số item và cơ chế snap vô nghĩa.
 *  3. Các trang giữ chiều cao theo nội dung, không thêm spacer rỗng ở cuối.
 *  4. IntersectionObserver: sentinel lazy-load + báo trang đang xem.
 */

/**
 * Mock IntersectionObserver.
 *
 * Ghi lại element đã observe để test tìm đúng observer cần kích hoạt —
 * component tạo 2 observer (sentinel + trang đang xem) nên "observer cuối
 * cùng" không còn là cách xác định ổn định.
 */
function mockIntersectionObserver() {
  const observers = []
  const original = globalThis.IntersectionObserver
  globalThis.IntersectionObserver = class {
    constructor(cb) {
      this.cb = cb
      this.observed = []
      observers.push(this)
    }
    observe(el) {
      this.observed.push(el)
    }
    unobserve() {}
    disconnect() {}
  }
  return {
    observers,
    /** Observer đã observe element khớp selector. */
    findByObserved(selector) {
      return observers.find((o) => o.observed.some((el) => el?.matches?.(selector)))
    },
    restore() {
      globalThis.IntersectionObserver = original
    },
  }
}

describe('ScrollView', () => {
  function rows(count) {
    return Array.from({ length: count }, (_, i) => (
      <div key={i} data-scrollview-row>
        Row {i + 1}
      </div>
    ))
  }

  it('bật scroll snap dọc + scroll-behavior smooth', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    const view = screen.getByTestId('scroll-view')
    expect(view.className).toContain('snap-y')
    expect(view.className).toContain('scroll-smooth')
    expect(view.className).toContain('overflow-y-auto')
    expect(view.className).toContain('ed-scroll-sm')
  })

  it('dùng snap-proximity (không mandatory) để nội dung dài vẫn cuộn tới hết', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    const view = screen.getByTestId('scroll-view')
    expect(view.className).toContain('snap-proximity')
    // `mandatory` sẽ "dính" người dùng vào trang đang xem kể cả khi trang cao
    // hơn khung cuộn → mất nội dung.
    expect(view.className).not.toContain('snap-mandatory')
  })

  it('KHÔNG dùng max-h — chiều cao phải cố định để section không phình', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    const view = screen.getByTestId('scroll-view')
    expect(view.className).not.toContain('max-h')
    // Chiều cao set qua style (CSS length), không phải class max-h.
    const frame = screen.getByTestId('scroll-view-frame')
    expect(frame.style.height).toBeTruthy()
  })

  it('chiều cao mặc định bám viewport', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    const frame = screen.getByTestId('scroll-view-frame')
    expect(frame.style.height).toContain('vh')
    // Container trong lấp đầy frame → `height: 100%` resolve được khi
    // caller truyền height="100%" (cha có chiều cao xác định).
    expect(screen.getByTestId('scroll-view').className).toContain('h-full')
  })

  it('mỗi trang là 1 <section> riêng với snap-start', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages.length).toBeGreaterThanOrEqual(1)
    expect(pages[0].tagName).toBe('SECTION')
    expect(pages[0].className).toContain('snap-start')
  })

  it('KHÔNG đệm trang bằng min-h-full — không có khoảng trắng giữa các trang', () => {
    render(<ScrollView label="Danh sách" items={rows(30)} />)
    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages.length).toBeGreaterThan(1)
    // `min-h-full` tạo khoảng trắng giữa content thật và đầu trang sau →
    // nhìn như lỗi render. Trang giữ chiều cao theo content.
    for (const page of pages) {
      expect(page.className).not.toContain('min-h-full')
    }
  })

  it('không thêm tail spacer rỗng cho trang cuối ngắn', () => {
    render(<ScrollView label="Danh sách" items={rows(30)} />)
    expect(screen.queryByTestId('scroll-view-tail-spacer')).not.toBeInTheDocument()
  })

  it('list 1 trang duy nhất → không có khoảng trắng', () => {
    render(<ScrollView label="Danh sách" items={rows(1)} />)
    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages).toHaveLength(1)
    expect(pages[0].className).not.toContain('min-h-full')
  })

  it('nội dung ngắn hơn khung → co về chiều cao tự nhiên, không giữ khung cố định', () => {
    // jsdom không layout → mọi chiều cao = 0, nên mô phỏng số đo thật:
    // probe (khung đích) cao 640px, nội dung 1 trang chỉ 150px.
    const rectSpy = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockImplementation(function mockRect() {
        const height =
          this.getAttribute?.('data-testid') === 'scroll-view-probe'
            ? 640
            : this.hasAttribute?.('data-scrollview-page')
              ? 150
              : 0
        return { height, width: 500, top: 0, left: 0, bottom: height, right: 500, x: 0, y: 0 }
      })
    // `scrollHeight` cũng luôn 0 trong jsdom → giả lập theo chiều cao trang.
    const scrollHeightSpy = vi
      .spyOn(Element.prototype, 'scrollHeight', 'get')
      .mockImplementation(function mockScrollHeight() {
        return this.hasAttribute?.('data-scrollview-page') ? 150 : 0
      })

    render(<ScrollView label="Danh sách" items={rows(2)} />)

    const frame = screen.getByTestId('scroll-view-frame')
    const view = screen.getByTestId('scroll-view')
    // Không còn khoảng trắng trơn: frame cao đúng bằng nội dung.
    expect(frame.style.height).toBe('auto')
    expect(view.className).not.toContain('overflow-y-auto')
    expect(view.className).not.toContain('snap-y')
    // Không có vùng cuộn → không chiếm tab order.
    expect(view).not.toHaveAttribute('tabindex')

    scrollHeightSpy.mockRestore()
    rectSpy.mockRestore()
  })

  it('mọi item vẫn render (chia trang không mất dữ liệu)', () => {
    render(<ScrollView label="Danh sách" items={rows(12)} />)
    for (let i = 1; i <= 12; i += 1) {
      expect(screen.getByText(`Row ${i}`)).toBeInTheDocument()
    }
  })

  it('vùng cuộn có role=region + aria-label + tabIndex để dùng bàn phím được', () => {
    render(<ScrollView label="Danh sách bệnh nhân" items={rows(3)} />)
    const view = screen.getByRole('region', { name: 'Danh sách bệnh nhân' })
    expect(view).toHaveAttribute('tabindex', '0')
  })

  it('hiện sentinel lazy-load khi còn dữ liệu, ẩn khi hết', () => {
    const { rerender } = render(<ScrollView label="Danh sách" hasMore items={rows(3)} />)
    expect(screen.getByTestId('scroll-view-sentinel')).toBeInTheDocument()

    rerender(<ScrollView label="Danh sách" hasMore={false} items={rows(3)} />)
    expect(screen.queryByTestId('scroll-view-sentinel')).not.toBeInTheDocument()
  })

  it('gọi onLoadMore khi sentinel lọt vào khung cuộn', () => {
    const onLoadMore = vi.fn()
    const { findByObserved, restore } = mockIntersectionObserver()

    try {
      render(<ScrollView label="Danh sách" hasMore onLoadMore={onLoadMore} items={rows(3)} />)
      const sentinelObserver = findByObserved('[data-testid="scroll-view-sentinel"]')
      expect(sentinelObserver).toBeDefined()
      sentinelObserver.cb([{ isIntersecting: true, intersectionRatio: 1, target: null }])
      expect(onLoadMore).toHaveBeenCalled()
    } finally {
      restore()
    }
  })

  it('KHÔNG gọi onLoadMore khi đã hết dữ liệu', () => {
    const onLoadMore = vi.fn()
    const { findByObserved, restore } = mockIntersectionObserver()

    try {
      render(
        <ScrollView label="Danh sách" hasMore={false} onLoadMore={onLoadMore} items={rows(3)} />,
      )
      const sentinelObserver = findByObserved('[data-testid="scroll-view-sentinel"]')
      expect(sentinelObserver).toBeUndefined()
      expect(onLoadMore).not.toHaveBeenCalled()
    } finally {
      restore()
    }
  })

  it('báo trang đang xem qua onPageChange', () => {
    const onPageChange = vi.fn()
    const { findByObserved, restore } = mockIntersectionObserver()

    try {
      render(<ScrollView label="Danh sách" onPageChange={onPageChange} items={rows(30)} />)
      const pageObserver = findByObserved('[data-scrollview-page]')
      expect(pageObserver).toBeDefined()
      const target = document.createElement('section')
      target.setAttribute('data-scrollview-page', '2')
      act(() => {
        pageObserver.cb([{ isIntersecting: true, intersectionRatio: 0.9, target }])
      })
      expect(onPageChange).toHaveBeenCalledWith(2)
    } finally {
      restore()
    }
  })

  it('renderPage nhận mảng row của từng trang + index gốc của row đầu trang', () => {
    const renderPage = vi.fn((pageItems) => <ol>{pageItems}</ol>)
    render(<ScrollView label="Danh sách" items={rows(4)} renderPage={renderPage} />)
    expect(renderPage).toHaveBeenCalled()
    // Mỗi lần gọi nhận 1 mảng row.
    expect(Array.isArray(renderPage.mock.calls[0][0])).toBe(true)
    // Tham số thứ 3 = index gốc của row đầu trang (để stagger liên tục).
    expect(renderPage.mock.calls[0][2]).toBe(0)
  })

  it('ẩn pagination dots mặc định (opt-in)', () => {
    render(<ScrollView label="Danh sách" items={rows(3)} />)
    // jsdom không đo được chiều cao → chunk mặc định 1 row/trang → nhiều trang.
    expect(screen.queryByTestId('scroll-view-dots')).not.toBeInTheDocument()
  })

  it('hiện pagination dots khi bật showPageDots và có nhiều hơn 1 trang', () => {
    const { rerender } = render(<ScrollView label="Danh sách" showPageDots items={rows(3)} />)
    expect(screen.getByTestId('scroll-view-dots')).toBeInTheDocument()

    rerender(<ScrollView label="Danh sách" showPageDots items={[]} />)
    expect(screen.queryByTestId('scroll-view-dots')).not.toBeInTheDocument()
  })

  it('dot đang xem có aria-current để screen reader đọc được trạng thái', () => {
    const { restore } = mockIntersectionObserver()

    try {
      render(<ScrollView label="Danh sách" showPageDots items={rows(30)} />)
      const dots = screen.getByTestId('scroll-view-dots').querySelectorAll('button')
      expect(dots.length).toBeGreaterThan(1)
      expect(dots[0]).toHaveAttribute('aria-current', 'true')
      expect(dots[1]).not.toHaveAttribute('aria-current')
    } finally {
      restore()
    }
  })
})

/**
 * Test cho chế độ GRID (`columns`).
 *
 * Bug gốc: `ScrollView` chia trang theo TỔNG CHIỀU CAO, không biết grid có bao
 * nhiêu cột → ranh giới trang rơi giữa 1 hàng (5 card / 3 cột → trang 1 vẽ 3
 * card, trang 2 vẽ 2 card dở) và mỗi trang là 1 `<section>` riêng nên hàng dở
 * cuối trang N dính sát hàng đầu trang N+1 → lưới nhìn méo.
 */
describe('ScrollView — chế độ grid (columns)', () => {
  /** Render 1 trang dưới dạng grid N cột (mỗi item = 1 card). */
  function renderGridPage(pageItems) {
    return (
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {pageItems.map((i) => (
          <div key={i}>{`Card ${i + 1}`}</div>
        ))}
      </div>
    )
  }

  it('chia trang theo hàng — số item mỗi trang là bội số của số cột', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages.length).toBeGreaterThan(1)
    // Mọi trang (trừ trang cuối) phải là bội số của 3 → không cắt đôi hàng.
    pages.slice(0, -1).forEach((page) => {
      expect(page.querySelectorAll('.grid > div').length % 3).toBe(0)
    })
    // Trang cuối không được rỗng.
    const last = pages[pages.length - 1]
    expect(last.querySelectorAll('.grid > div').length).toBeGreaterThan(0)
  })

  it('10 item / 3 cột / 2 hàng mỗi trang → trang 6 item rồi trang 4 item', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages.map((p) => p.querySelectorAll('.grid > div').length)).toEqual([6, 4])
  })

  it('không cắt đôi hàng giữa 2 trang (item liên tục, không lặp/mất)', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    const seen = pages.flatMap((p) =>
      Array.from(p.querySelectorAll('.grid > div')).map((el) => el.textContent),
    )
    expect(seen).toEqual([
      'Card 1',
      'Card 2',
      'Card 3',
      'Card 4',
      'Card 5',
      'Card 6',
      'Card 7',
      'Card 8',
      'Card 9',
      'Card 10',
    ])
  })

  it('áp khoảng cách giữa các trang (page gap) khi bật columns', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    for (const page of pages) {
      expect(page.className).toContain('pb-6')
    }
  })

  it('pageGapClassName tuỳ chỉnh được', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        pageGapClassName="pb-10"
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    for (const page of pages) {
      expect(page.className).toContain('pb-10')
      expect(page.className).not.toContain('pb-6')
    }
  })

  it('KHÔNG bật columns → không có page gap (hành vi cũ giữ nguyên)', () => {
    const items = Array.from({ length: 30 }, (_, i) => i)
    render(<ScrollView label="Danh sách" items={items} />)

    const pages = screen.getAllByTestId('scroll-view-page')
    for (const page of pages) {
      expect(page.className).not.toContain('pb-6')
      expect(page.className).not.toContain('pb-')
    }
  })

  it('columns <= 0 → fallback hành vi cũ (không có page gap)', () => {
    const items = Array.from({ length: 30 }, (_, i) => i)
    render(<ScrollView label="Danh sách" items={items} columns={0} />)

    const pages = screen.getAllByTestId('scroll-view-page')
    for (const page of pages) {
      expect(page.className).not.toContain('pb-6')
    }
  })

  it('3 item / 3 cột → đúng 1 trang, không có trang rỗng', () => {
    const items = Array.from({ length: 3 }, (_, i) => i)
    render(
      <ScrollView
        label="Danh sách handout"
        items={items}
        columns={3}
        rowsPerPage={2}
        renderPage={renderGridPage}
      />,
    )

    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages).toHaveLength(1)
    expect(pages[0].querySelectorAll('.grid > div')).toHaveLength(3)
  })
})
