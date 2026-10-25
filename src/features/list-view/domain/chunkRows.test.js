import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ROW_HEIGHT,
  MAX_ROWS_PER_PAGE,
  chunkByHeight,
  chunkRows,
  medianHeight,
  pageOffsets,
  rowsPerPage,
} from './chunkRows'

describe('medianHeight — chiều cao điển hình của row', () => {
  it('số lẻ → chính giữa sau khi sort', () => {
    expect(medianHeight([87, 99, 75])).toBe(87)
  })

  it('số chẵn → trung bình 2 giữa', () => {
    expect(medianHeight([87, 99])).toBe(93)
  })

  it('không quan tâm thứ tự input', () => {
    expect(medianHeight([99, 75, 87])).toBe(87)
  })

  it('bỏ qua số 0 / âm / NaN', () => {
    expect(medianHeight([0, 87, -5, Number.NaN, 99])).toBe(93)
  })

  it('rỗng / không phải mảng → 0', () => {
    expect(medianHeight([])).toBe(0)
    expect(medianHeight(null)).toBe(0)
    expect(medianHeight([0, 0])).toBe(0)
  })
})

describe('rowsPerPage', () => {
  it('chia theo chiều cao thật: viewport 700px / row 87px → 8 row', () => {
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: 87 })).toBe(8)
  })

  it('lấy TRÒN XUỐNG để row cuối không bao giờ tràn quá 1 màn hình', () => {
    // 700 / 100 = 7 → đúng 7, không phải 7.0 rồi làm tròn lên 8.
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: 100 })).toBe(7)
    // 700 / 250 = 2.8 → 2 (không phải 3).
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: 250 })).toBe(2)
  })

  it('row cao hơn viewport → vẫn tối thiểu 1 row (không chia thành trang rỗng)', () => {
    expect(rowsPerPage({ viewportHeight: 100, rowHeight: 500 })).toBe(1)
  })

  it('viewport/row không hợp lệ → fallback 1 row', () => {
    expect(rowsPerPage({ viewportHeight: 0, rowHeight: 87 })).toBe(1)
    expect(rowsPerPage({ viewportHeight: -10, rowHeight: 87 })).toBe(1)
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: 0 })).toBe(1)
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: Number.NaN })).toBe(1)
  })

  it('chặn trường hợp rowHeight đo sai quá nhỏ → không vượt MAX_ROWS_PER_PAGE', () => {
    expect(rowsPerPage({ viewportHeight: 700, rowHeight: 0.1 })).toBe(MAX_ROWS_PER_PAGE)
  })
})

describe('chunkRows', () => {
  it('chia đúng theo kích thước trang, trang cuối có thể ngắn', () => {
    const items = [1, 2, 3, 4, 5, 6, 7]
    expect(chunkRows(items, 3)).toEqual([
      [1, 2, 3],
      [4, 5, 6],
      [7],
    ])
  })

  it('list rỗng → không có trang nào', () => {
    expect(chunkRows([], 5)).toEqual([])
  })

  it('perPage <= 0 → vẫn chia hợp lệ (tối thiểu 1 row/trang)', () => {
    expect(chunkRows([1, 2], 0)).toEqual([[1], [2]])
  })

  it('items không phải mảng → trả mảng rỗng', () => {
    expect(chunkRows(null, 5)).toEqual([])
    expect(chunkRows(undefined, 5)).toEqual([])
  })
})

describe('chunkByHeight — chia trang theo TỔNG CHIỀU CAO thật', () => {
  it('chọn phương án lấp kín khi tràn nhẹ hơn hở trống', () => {
    // viewport 640, row 135 → 4 row = 540 (hở 100), 5 row = 675 (tràn 35)
    // → tràn 35 < hở 100 → lấy 5 row.
    const items = Array.from({ length: 20 }, (_, i) => i)
    const heights = items.map(() => 135)
    const pages = chunkByHeight(items, heights, 640)
    expect(pages[0]).toHaveLength(5)
    expect(pages[1][0]).toBe(5)
  })

  it('giữ trang ngắn khi hở trống ít hơn tràn', () => {
    // viewport 640, row 100 → 6 row = 600 (hở 40), 7 row = 700 (tràn 60)
    // → hở 40 < tràn 60 → dừng ở 6 row, không cắt row nào.
    const items = Array.from({ length: 12 }, (_, i) => i)
    const heights = items.map(() => 100)
    const pages = chunkByHeight(items, heights, 640)
    expect(pages[0]).toHaveLength(6)
    expect(pages[1]).toHaveLength(6)
  })

  it('row cao không đều → mỗi trang gom theo tổng chiều cao', () => {
    // 100 + 300 = 400 (hở 240); thêm 250 → 650 (tràn 10) → tràn < hở → 3 row.
    const items = [1, 2, 3, 4]
    const pages = chunkByHeight(items, [100, 300, 250, 100], 640)
    expect(pages[0]).toEqual([1, 2, 3])
    expect(pages[1]).toEqual([4])
  })

  it('row cao hơn viewport → 1 mình 1 trang, không mất dữ liệu', () => {
    const items = [1, 2]
    const pages = chunkByHeight(items, [900, 900], 640)
    expect(pages).toEqual([[1], [2]])
  })

  it('trang cuối có thể ngắn hơn viewport (không còn row để lấp đầy)', () => {
    const items = Array.from({ length: 8 }, (_, i) => i)
    const heights = items.map(() => 100)
    const pages = chunkByHeight(items, heights, 640)
    expect(pages[0]).toHaveLength(6)
    expect(pages[1]).toHaveLength(2)
  })

  it('chưa đo được chiều cao → fallback sang chia theo số lượng', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    // `heights` rỗng → không khớp độ dài → fallback.
    const pages = chunkByHeight(items, [], 640)
    expect(pages.flat()).toEqual(items)
    expect(pages.length).toBeGreaterThan(1)
  })

  it('heights lệch độ dài items → fallback (không mất item)', () => {
    const items = [1, 2, 3]
    const pages = chunkByHeight(items, [100], 640)
    expect(pages.flat()).toEqual(items)
  })

  it('list rỗng → không có trang nào', () => {
    expect(chunkByHeight([], [], 640)).toEqual([])
  })

  it('không mất item nào (thứ tự giữ nguyên)', () => {
    const items = Array.from({ length: 37 }, (_, i) => i)
    const heights = items.map((_, i) => 60 + (i % 5) * 20)
    const pages = chunkByHeight(items, heights, 640)
    expect(pages.flat()).toEqual(items)
  })
})

describe('pageOffsets — index gốc của item đầu mỗi trang', () => {
  it('trang đầu offset 0, trang sau cộng dồn số row của các trang trước', () => {
    expect(pageOffsets([[1, 2, 3], [4, 5, 6], [7]])).toEqual([0, 3, 6])
  })

  it('mảng rỗng → không có offset', () => {
    expect(pageOffsets([])).toEqual([])
    expect(pageOffsets(null)).toEqual([])
  })

  it('dùng để giữ stagger liên tục qua các trang', () => {
    const pages = chunkRows([1, 2, 3, 4, 5], 2)
    const starts = pageOffsets(pages)
    expect(starts).toEqual([0, 2, 4])
  })
})

describe('DEFAULT_ROW_HEIGHT', () => {
  it('là chiều cao row editorial mặc định (py-5 + nội dung)', () => {
    expect(DEFAULT_ROW_HEIGHT).toBe(87)
  })
})
