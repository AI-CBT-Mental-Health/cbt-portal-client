import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ROW_HEIGHT,
  MAX_ROWS_PER_PAGE,
  chunkByColumns,
  chunkByHeight,
  chunkRows,
  gridRowHeights,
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
    expect(chunkRows(items, 3)).toEqual([[1, 2, 3], [4, 5, 6], [7]])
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

describe('gridRowHeights — chiều cao từng hàng của grid', () => {
  it('1 hàng = max chiều cao item trong hàng (CSS Grid stretch)', () => {
    // Hàng 1: item cao 100, 200, 150 → cao 200. Hàng 2: 80, 90 → cao 90.
    expect(gridRowHeights([100, 200, 150, 80, 90], 3)).toEqual([200, 90])
  })

  it('hàng cuối thiếu item → vẫn tính từ các item có mặt', () => {
    expect(gridRowHeights([100, 120], 3)).toEqual([120])
  })

  it('item đo hỏng (0 / NaN) → dùng DEFAULT_ROW_HEIGHT cho hàng đó', () => {
    expect(gridRowHeights([0, Number.NaN], 2)).toEqual([DEFAULT_ROW_HEIGHT])
  })

  it('columns không hợp lệ → mảng rỗng', () => {
    expect(gridRowHeights([100], 0)).toEqual([])
    expect(gridRowHeights([100], -1)).toEqual([])
  })
})

describe('chunkByColumns — chia trang theo HÀNG của grid', () => {
  /** 10 item, mỗi item cao 100px. */
  const tenItems = Array.from({ length: 10 }, (_, i) => i)
  const tenHeights = tenItems.map(() => 100)

  it('10 item / 3 cột / 2 hàng mỗi trang → trang 6 item + trang 4 item', () => {
    const pages = chunkByColumns(tenItems, tenHeights, 700, 3, { rowsPerPage: 2 })
    expect(pages).toEqual([
      [0, 1, 2, 3, 4, 5],
      [6, 7, 8, 9],
    ])
    // Không trang nào cắt đôi hàng: mọi trang (trừ trang cuối) là bội số 3.
    expect(pages[0]).toHaveLength(6)
    expect(pages[1]).toHaveLength(4)
  })

  it('3 item / 3 cột → đúng 1 trang, KHÔNG có trang rỗng thừa', () => {
    const items = [1, 2, 3]
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      700,
      3,
      { rowsPerPage: 2 },
    )
    expect(pages).toEqual([[1, 2, 3]])
    expect(pages).toHaveLength(1)
  })

  it('5 item / 3 cột → trang đầu 3 item (đủ 1 hàng), trang sau 2 item dở', () => {
    const items = [1, 2, 3, 4, 5]
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      700,
      3,
      { rowsPerPage: 1 },
    )
    expect(pages).toEqual([
      [1, 2, 3],
      [4, 5],
    ])
  })

  it('số item mỗi trang LUÔN là bội số của số cột (trừ trang cuối)', () => {
    const items = Array.from({ length: 25 }, (_, i) => i)
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      700,
      3,
      { rowsPerPage: 2 },
    )
    pages.slice(0, -1).forEach((page) => {
      expect(page.length % 3).toBe(0)
    })
    // Trang cuối có thể dở — nhưng không được rỗng.
    expect(pages[pages.length - 1].length).toBeGreaterThan(0)
  })

  it('columns = 1 (không gap) → hành vi GIỐNG hành vi chia theo chiều cao', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    const heights = items.map(() => 100)
    const byColumns = chunkByColumns(items, heights, 640, 1, { rowGap: 0 })
    const byHeight = chunkByHeight(items, heights, 640)
    expect(byColumns.map((p) => p.length)).toEqual(byHeight.map((p) => p.length))
  })

  it('tôn trọng MAX_ROWS_PER_PAGE', () => {
    const items = Array.from({ length: 400 }, (_, i) => i)
    const pages = chunkByColumns(
      items,
      items.map(() => 10),
      700,
      3,
      { rowsPerPage: 999 },
    )
    // rowsPerPage bị chặn ở MAX_ROWS_PER_PAGE → 1 trang = 3 × MAX item.
    expect(pages[0].length).toBe(3 * MAX_ROWS_PER_PAGE)
  })

  it('columns <= 0 / không hợp lệ → fallback sang hành vi cũ (chunkByHeight)', () => {
    const items = Array.from({ length: 20 }, (_, i) => i)
    const heights = items.map(() => 100)
    expect(chunkByColumns(items, heights, 640, 0)).toEqual(chunkByHeight(items, heights, 640))
    expect(chunkByColumns(items, heights, 640, -3)).toEqual(chunkByHeight(items, heights, 640))
    expect(chunkByColumns(items, heights, 640, Number.NaN)).toEqual(
      chunkByHeight(items, heights, 640),
    )
    expect(chunkByColumns(items, heights, 640, undefined)).toEqual(
      chunkByHeight(items, heights, 640),
    )
  })

  it('không mất item nào (thứ tự giữ nguyên)', () => {
    const items = Array.from({ length: 37 }, (_, i) => i)
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      700,
      3,
      { rowsPerPage: 2 },
    )
    expect(pages.flat()).toEqual(items)
  })

  it('list rỗng → không có trang nào', () => {
    expect(chunkByColumns([], [], 700, 3)).toEqual([])
  })

  it('tự tính số hàng theo viewport khi không ép rowsPerPage', () => {
    // Item cao 100px, viewport 640px → 6 hàng lấp đầy (600px), thêm hàng 7 → 700
    // (tràn 60 > hở 40) → dừng ở 6 hàng.
    const items = Array.from({ length: 30 }, (_, i) => i)
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      640,
      3,
    )
    expect(pages[0]).toHaveLength(18)
    expect(pages[1]).toHaveLength(12)
  })

  it('row-gap được tính vào chiều cao trang → không tràn khung cuộn', () => {
    // Item cao 100px, row-gap 24px, viewport 320px.
    // 1 hàng = 100; 2 hàng = 100 + 24 + 100 = 224 (hở 96); 3 hàng = 224 + 24 + 100
    // = 348 (tràn 28 < hở 96) → lấy 3 hàng.
    const items = Array.from({ length: 30 }, (_, i) => i)
    const pages = chunkByColumns(
      items,
      items.map(() => 100),
      320,
      3,
      { rowGap: 24 },
    )
    expect(pages[0]).toHaveLength(9)
  })

  it('pageGap được trừ khỏi viewport dành cho nội dung trang', () => {
    // Không pageGap: viewport 320 → 3 hàng (9 item).
    // Có pageGap 100: viewport nội dung = 220 → 2 hàng (6 item).
    const items = Array.from({ length: 30 }, (_, i) => i)
    const withoutGap = chunkByColumns(
      items,
      items.map(() => 100),
      320,
      3,
    )
    const withGap = chunkByColumns(
      items,
      items.map(() => 100),
      320,
      3,
      { pageGap: 100 },
    )
    expect(withoutGap[0]).toHaveLength(9)
    expect(withGap[0]).toHaveLength(6)
  })

  it('hàng cao hơn viewport → vẫn 1 hàng/trang, không trang rỗng, không mất item', () => {
    const items = [1, 2, 3, 4, 5, 6]
    const pages = chunkByColumns(
      items,
      items.map(() => 900),
      640,
      3,
    )
    expect(pages.flat()).toEqual(items)
    pages.forEach((page) => expect(page.length).toBeGreaterThan(0))
  })

  it('chưa đo được chiều cao → vẫn chia theo hàng (không cắt đôi hàng)', () => {
    const items = Array.from({ length: 10 }, (_, i) => i)
    const pages = chunkByColumns(items, [], 700, 3, { rowsPerPage: 2 })
    expect(pages[0]).toHaveLength(6)
    expect(pages[1]).toHaveLength(4)
  })
})
