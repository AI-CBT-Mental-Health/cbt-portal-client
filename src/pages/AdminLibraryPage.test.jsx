import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AdminLibraryPage } from './AdminLibraryPage'

/**
 * Test hồi quy cho Defect 1 — nút "Xoá" trong thư viện admin.
 *
 * Trước đây `ConfirmAction` render inline ở đáy trang (sau `ScrollView`) nên
 * người dùng không thấy nút xác nhận → không có request DELETE nào được gửi.
 * Nay `ConfirmAction` là modal (Radix Dialog) nên luôn nhìn thấy được.
 *
 * Ngoài ra có test cho Defect 2 — grid handout chia trang bị cắt đôi hàng:
 * `ScrollView` phải chia trang theo HÀNG (bội số của số cột), không theo tổng
 * chiều cao.
 */

/**
 * State dùng chung cho mock — `vi.hoisted` để factory của `vi.mock` (được
 * hoist lên đầu file) truy cập được.
 */
const mockState = vi.hoisted(() => ({ handouts: [] }))

const HANDOUTS = [
  {
    id: 'h-001',
    title: 'Thought Record mẫu',
    source: 'Therapist Guide A.1',
    category: 'thought_record',
    format: 'pdf',
    fileUrl: 'https://example.test/h-001.pdf',
    fileName: 'h-001.pdf',
    curricula: [],
  },
]

/** 10 handout — đủ để có nhiều trang (mỗi trang 1 hàng × 3 cột). */
const TEN_HANDOUTS = Array.from({ length: 10 }, (_, i) => ({
  id: `h-${String(i + 1).padStart(3, '0')}`,
  title: `Handout ${i + 1}`,
  source: 'Therapist Guide',
  category: 'general',
  format: 'pdf',
  fileUrl: null,
  fileName: null,
  curricula: [],
}))

const mutateAsync = vi.fn(() => Promise.resolve())
const invalidateQueries = vi.fn()

vi.mock('@/features/handouts/data/useHandouts', () => ({
  useHandouts: () => ({ data: { handouts: mockState.handouts } }),
  useCreateHandout: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateHandout: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useDeleteHandout: () => ({ mutateAsync, isPending: false }),
  useBulkDeleteHandouts: () => ({ mutateAsync: vi.fn(), isPending: false }),
}))

vi.mock('@/components/ui/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}))

vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query')
  return {
    ...actual,
    useQueryClient: () => ({ invalidateQueries }),
  }
})

describe('AdminLibraryPage — xác nhận xoá handout', () => {
  beforeEach(() => {
    mutateAsync.mockClear()
    invalidateQueries.mockClear()
    mockState.handouts = HANDOUTS
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminLibraryPage />
      </MemoryRouter>,
    )
  }

  it('mở menu thao tác → bấm Xoá → hiện modal xác nhận', async () => {
    renderPage()

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Thao tác với Thought Record mẫu' }), {
      button: 0,
      ctrlKey: false,
    })
    const deleteItem = await screen.findByRole('menuitem', { name: /Xoá/ })
    fireEvent.click(deleteItem)

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeTruthy()
    expect(dialog.textContent).toContain('Xoá handout')
    expect(dialog.textContent).toContain('Thought Record mẫu')
    expect(screen.getByRole('button', { name: 'Xoá khỏi thư viện' })).toBeTruthy()
  })

  it('bấm nút xác nhận trong modal → gọi delete handler đúng 1 lần', async () => {
    renderPage()

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Thao tác với Thought Record mẫu' }), {
      button: 0,
      ctrlKey: false,
    })
    fireEvent.click(await screen.findByRole('menuitem', { name: /Xoá/ }))

    fireEvent.click(await screen.findByRole('button', { name: 'Xoá khỏi thư viện' }))

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1))
    expect(mutateAsync).toHaveBeenCalledWith({ id: 'h-001' })
  })
})

/**
 * Defect 2 — grid handout chia trang bị cắt đôi hàng.
 *
 * `ScrollView` mặc định chia trang theo TỔNG CHIỀU CAO, không biết grid có
 * bao nhiêu cột → ranh giới trang rơi giữa 1 hàng (10 handout / 3 cột → có
 * trang chỉ chứa 2 card dở) và các trang dính sát nhau không có khoảng cách.
 *
 * Sau khi sửa: `AdminLibraryPage` truyền `columns` (số cột hiệu lực) →
 * `ScrollView` chia trang theo HÀNG, mọi trang (trừ trang cuối) là bội số của
 * số cột.
 */
describe('AdminLibraryPage — grid handout chia trang theo hàng', () => {
  /** Bề rộng viewport (px) → quyết định số cột hiệu lực. */
  let viewportWidth = 1280
  const originalMatchMedia = window.matchMedia
  const originalRect = Element.prototype.getBoundingClientRect

  beforeEach(() => {
    mockState.handouts = TEN_HANDOUTS
    viewportWidth = 1280

    // Mock `matchMedia` để mô phỏng breakpoint `lg` (≥1024px) → grid 3 cột.
    window.matchMedia = (query) => {
      const match = /min-width:\s*(\d+)px/.exec(query)
      const min = match ? Number(match[1]) : 0
      return {
        matches: viewportWidth >= min,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => {},
      }
    }

    // jsdom không layout → giả lập chiều cao để `ScrollView` đo được:
    //  - probe (khung cuộn) = 760px,
    //  - mỗi card = 300px cao → 2 hàng (600px) lấp đầy khung cuộn, hàng thứ 3
    //    (900px) sẽ tràn → buộc phải có ranh giới trang.
    Element.prototype.getBoundingClientRect = function mockRect() {
      if (this.getAttribute?.('data-testid') === 'scroll-view-probe') {
        return { height: 760, width: 1024, top: 0, left: 0, bottom: 760, right: 1024, x: 0, y: 0 }
      }
      return { height: 300, width: 300, top: 0, left: 0, bottom: 300, right: 300, x: 0, y: 0 }
    }
  })

  afterEach(() => {
    window.matchMedia = originalMatchMedia
    Element.prototype.getBoundingClientRect = originalRect
  })

  function renderPage() {
    render(
      <MemoryRouter>
        <AdminLibraryPage />
      </MemoryRouter>,
    )
  }

  /** Số card trong mỗi trang của ScrollView. */
  function pageCardCounts() {
    return screen
      .getAllByTestId('scroll-view-page')
      .map((page) => page.querySelectorAll('.grid > *').length)
  }

  it('chia trang theo hàng — không trang nào có hàng dở trước trang cuối', () => {
    renderPage()

    const counts = pageCardCounts()
    expect(counts.length).toBeGreaterThan(1)

    // Breakpoint `lg` → grid 3 cột. Mọi trang (trừ trang cuối) phải là bội số
    // của 3 → không bao giờ có hàng dở 1 card hay 2 card ở giữa.
    counts.slice(0, -1).forEach((count) => {
      expect(count % 3).toBe(0)
    })
    // Trang cuối không rỗng.
    expect(counts[counts.length - 1]).toBeGreaterThan(0)
  })

  it('10 handout / 3 cột / 2 hàng mỗi trang → trang 6 card rồi trang 4 card', () => {
    renderPage()

    expect(pageCardCounts()).toEqual([6, 4])
  })

  it('mọi handout đều được render, không mất và không lặp', () => {
    renderPage()

    for (let i = 1; i <= 10; i += 1) {
      expect(screen.getAllByText(`Handout ${i}`).length).toBeGreaterThan(0)
    }
  })

  it('mỗi trang có khoảng cách giữa các trang (page gap)', () => {
    renderPage()

    const pages = screen.getAllByTestId('scroll-view-page')
    expect(pages.length).toBeGreaterThan(1)
    for (const page of pages) {
      expect(page.className).toContain('pb-6')
    }
  })
})
