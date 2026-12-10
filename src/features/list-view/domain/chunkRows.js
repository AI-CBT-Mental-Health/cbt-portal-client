/**
 * @file chunkRows — chia danh sách thành các "trang" cho ScrollView.
 *
 * ## MÔ HÌNH: 1 TRANG = LẤP ĐẦY VIEWPORT, ROW KHÔNG BỊ CẮT
 *
 * Danh sách trong portal là **row ngang** (bảng: avatar + tên + mức độ + CTA),
 * chiều cao mỗi row ~87px. Scroll snap kiểu TikTok (1 trang = 100% viewport,
 * mọi trang đều fill) không hợp: trang cuối chỉ có 2 row thì 700px bên dưới
 * trống trơn, trông như lỗi render.
 *
 * Vì vậy: **1 trang = đủ row để lấp gần đầy viewport**, không row nào bị cắt.
 *
 * ## CHIA THEO TỔNG CHIỀU CAO, KHÔNG THEO SỐ ROW
 *
 * Cách cũ chia theo `floor(viewport / rowHeight)` — giả định mọi row cao bằng
 * nhau. Thực tế row trong project rất khác nhau (`EditorialRow` có size
 * sm/md/lg, row custom tự set padding):
 *  - row 81px, viewport 640px → `floor(640/81) = 7` row = 567px → **hở 73px
 *    trống giữa trang** (row nằm sát đầu trang, phần dưới trống).
 *  - row 135px, viewport 640px → `floor(640/135) = 4` row = 540px → **hở
 *    100px**.
 *
 * Cách đúng: đo chiều cao THẬT của từng row, rồi cộng dồn cho tới khi chạm
 * giới hạn viewport. Trang luôn lấp gần đầy, không row nào bị cắt, và không
 * có khoảng trống thừa.
 *
 * Row cao hơn viewport (row bất thường, nội dung dài) → một mình 1 trang.
 * Trang đó cao hơn khung cuộn → `snap-proximity` (không phải `mandatory`)
 * đảm bảo người dùng vẫn cuộn tới hết được.
 *
 * ## LIST LÀ GRID → CHIA THEO HÀNG, KHÔNG THEO PIXEL
 *
 * `chunkByHeight` biết chiều cao nhưng **không biết số cột** của grid → ranh
 * giới trang có thể rơi giữa 1 hàng (vd 5 item, grid 3 cột → trang 1 vẽ 3
 * card rồi trang 2 vẽ 2 card dở). Thêm nữa, mỗi trang là 1 `<section>` riêng
 * nên hàng dở cuối trang N dính sát hàng đầu trang N+1 → các trang trông
 * chắn vào nhau thành 1 lưới méo mó.
 *
 * Vì vậy list dạng grid dùng đường chia theo **HÀNG** (`chunkByColumns` /
 * `chunkGrid`): 1 trang = số nguyên HÀNG × số CỘT item, hàng không bao giờ
 * bị cắt đôi. Số hàng mỗi trang vẫn được tính từ viewport để trang lấp
 * gần đầy (giữ nguyên heuristic tràn-vs-hở của `chunkByHeight`).
 *
 * @file features/list-view/domain/chunkRows.js
 */

/**
 * Chiều cao row dùng khi chưa đo được (SSR, jsdom, hoặc list rỗng).
 * 87px = padding py-5 (20px × 2) + nội dung ~47px, khớp row editorial mặc định.
 */
export const DEFAULT_ROW_HEIGHT = 87

/** Số row tối thiểu cho 1 trang — tránh trang rỗng. */
export const MIN_ROWS_PER_PAGE = 1

/** Số row tối đa cho 1 trang — chặn trường hợp đo sai quá nhỏ. */
export const MAX_ROWS_PER_PAGE = 50

/**
 * Chiều cao trung vị của các row.
 *
 * Dùng median thay vì max/min vì row trong list không đồng đều. Median đại
 * diện cho "row điển hình" — dùng làm **fallback** khi chưa đo được chiều cao
 * từng row (SSR/jsdom).
 *
 * @param {number[]} heights — chiều cao (px) của từng row đã đo
 * @returns {number} chiều cao trung vị (0 nếu không có số hợp lệ)
 */
export function medianHeight(heights) {
  if (!Array.isArray(heights)) return 0
  const valid = heights.filter((h) => Number.isFinite(h) && h > 0).sort((a, b) => a - b)
  if (valid.length === 0) return 0
  const mid = Math.floor(valid.length / 2)
  // Số phần tử lẻ → chính giữa; số chẵn → trung bình 2 giữa.
  return valid.length % 2 === 1 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2
}

/**
 * Tính số row trong 1 trang khi CHƯA đo được chiều cao từng row.
 *
 * Chỉ là fallback — khi đã đo được thì `chunkByHeight` chia theo tổng chiều
 * cao thật, chính xác hơn nhiều.
 *
 * @param {object} params
 * @param {number} params.viewportHeight — chiều cao khung cuộn (px)
 * @param {number} params.rowHeight — chiều cao điển hình của 1 row (px)
 * @returns {number} số row mỗi trang (>= 1)
 */
export function rowsPerPage({ viewportHeight, rowHeight }) {
  const viewport = Number(viewportHeight)
  const row = Number(rowHeight)
  if (!Number.isFinite(viewport) || viewport <= 0) return MIN_ROWS_PER_PAGE
  if (!Number.isFinite(row) || row <= 0) return MIN_ROWS_PER_PAGE

  const rows = Math.floor(viewport / row)
  if (!Number.isFinite(rows) || rows < MIN_ROWS_PER_PAGE) return MIN_ROWS_PER_PAGE
  return Math.min(rows, MAX_ROWS_PER_PAGE)
}

/**
 * Chia mảng `items` thành các trang theo SỐ LƯỢNG.
 *
 * Dùng khi chưa đo được chiều cao row (fallback của `chunkByHeight`).
 *
 * @param {Array<T>} items
 * @param {number} perPage — số row mỗi trang
 * @returns {Array<Array<T>>}
 * @template T
 */
export function chunkRows(items, perPage) {
  const list = Array.isArray(items) ? items : []
  const size = Math.max(Math.floor(Number(perPage) || 0), MIN_ROWS_PER_PAGE)

  if (list.length === 0) return []

  const pages = []
  for (let i = 0; i < list.length; i += size) {
    pages.push(list.slice(i, i + size))
  }
  return pages
}

/**
 * Chia mảng `items` thành các trang theo TỔNG CHIỀU CAO.
 *
 * ## QUY TẮC: TRANG LẤP GẦN ĐẦY VIEWPORT
 *
 * Với mỗi trang, tìm số row sao cho chiều cao trang **gần** viewport nhất:
 *  - gọi `gap` = khoảng trống còn lại (trang ngắn hơn viewport),
 *  - gọi `overflow` = phần tràn (trang dài hơn viewport).
 *
 * Chọn phương án có sai số nhỏ hơn:
 *  - `overflow < gap` → lấy thêm 1 row (trang tràn nhẹ) — màn hình lấp kín,
 *    chỉ row cuối bị cắt một chút.
 *  - ngược lại → dừng sớm (trang ngắn hơn, không cắt row nào).
 *
 * Vì sao không luôn lấp kín: để trang ngắn hơn viewport tạo **khoảng trống
 * trơn** giữa content và đầu trang sau — trông như lỗi render. Lấy kín thì
 * chỉ cắt nhẹ 1 row, chấp nhận được.
 *
 * Row nào đơn lẻ cao hơn viewport → một mình 1 trang.
 *
 * Nếu `heights` không khớp độ dài `items` (chưa đo xong) → fallback sang
 * `chunkRows` với chiều cao trung vị.
 *
 * @param {Array<T>} items — danh sách phẳng
 * @param {number[]} heights — chiều cao từng row, cùng thứ tự với `items`
 * @param {number} viewportHeight — chiều cao khung cuộn (px)
 * @returns {Array<Array<T>>}
 * @template T
 */
export function chunkByHeight(items, heights, viewportHeight) {
  const list = Array.isArray(items) ? items : []
  if (list.length === 0) return []

  const viewport = Number(viewportHeight)
  const measured = Array.isArray(heights) ? heights : []

  // Chưa đo được (SSR/jsdom) hoặc độ dài lệch → chia theo số lượng.
  if (!Number.isFinite(viewport) || viewport <= 0 || measured.length !== list.length) {
    const fallback = medianHeight(measured) || DEFAULT_ROW_HEIGHT
    return chunkRows(list, rowsPerPage({ viewportHeight: viewport, rowHeight: fallback }))
  }

  const heightAt = (i) => {
    const h = Number(measured[i])
    return Number.isFinite(h) && h > 0 ? h : DEFAULT_ROW_HEIGHT
  }

  const pages = []
  let start = 0

  while (start < list.length) {
    // Gom row cho tới khi trang đầy (tổng chiều cao <= viewport).
    let count = 0
    let height = 0
    while (
      start + count < list.length &&
      count < MAX_ROWS_PER_PAGE &&
      height + heightAt(start + count) <= viewport
    ) {
      height += heightAt(start + count)
      count += 1
    }

    // Xét phương án lấy thêm 1 row: tràn nhẹ có thể tốt hơn hở trống.
    const gap = viewport - height
    const nextHeight = height + heightAt(start + count)
    const overflow = nextHeight - viewport
    if (count > 0 && count < MAX_ROWS_PER_PAGE && start + count < list.length && overflow < gap) {
      height = nextHeight
      count += 1
    }

    if (count === 0) {
      // Row cao hơn viewport → một mình 1 trang.
      count = 1
      height = heightAt(start)
    }

    pages.push(list.slice(start, start + count))
    start += count
  }

  return pages
}

/**
 * Chiều cao từng HÀNG của grid, suy ra từ chiều cao từng item.
 *
 * 1 hàng = `columns` item liên tiếp. CSS Grid mặc định `align-items: stretch`
 * → mọi item trong hàng cao bằng item CAO NHẤT của hàng → chiều cao hàng =
 * max chiều cao item trong hàng.
 *
 * Gom theo `columns` trên TOÀN BỘ list (không theo từng trang) là đúng: mọi
 * trang đều chứa bội số của `columns` item → ranh giới trang rơi đúng vào
 * ranh giới hàng.
 *
 * @param {number[]} heights — chiều cao từng item, cùng thứ tự `items`
 * @param {number} columns — số cột
 * @returns {number[]} — chiều cao từng hàng (hàng thiếu số đo → DEFAULT_ROW_HEIGHT)
 */
export function gridRowHeights(heights, columns) {
  const cols = Math.floor(Number(columns))
  if (!Number.isFinite(cols) || cols < 1) return []

  const list = Array.isArray(heights) ? heights : []
  const rows = []
  for (let i = 0; i < list.length; i += cols) {
    let max = 0
    const end = Math.min(i + cols, list.length)
    for (let j = i; j < end; j += 1) {
      const h = Number(list[j])
      if (Number.isFinite(h) && h > max) max = h
    }
    rows.push(max > 0 ? max : DEFAULT_ROW_HEIGHT)
  }
  return rows
}

/**
 * Số HÀNG grid lấp gần đầy viewport — cùng heuristic với `chunkByHeight`
 * (tràn-vs-hở), nhưng đơn vị là HÀNG thay vì item.
 *
 * @param {object} params
 * @param {number[]} params.rowHeights — chiều cao từng hàng (theo thứ tự list)
 * @param {number} params.startRow — index hàng đầu của trang đang tính
 * @param {number} params.remainingRows — số hàng còn lại trong list
 * @param {number} params.viewportHeight — chiều cao khung cuộn (px)
 * @param {number} [params.rowGap] — khoảng cách giữa 2 hàng (px)
 * @returns {number} số hàng mỗi trang (>= 1)
 */
function gridRowsForPage({ rowHeights, startRow, remainingRows, viewportHeight, rowGap = 0 }) {
  const viewport = Number(viewportHeight)
  const gap = Number.isFinite(Number(rowGap)) && Number(rowGap) > 0 ? Number(rowGap) : 0

  // Chiều cao mà hàng tiếp theo cộng thêm (kể cả gap phía trên nó).
  const addedHeight = (count) => rowHeights[startRow + count] + (count > 0 ? gap : 0)

  let count = 0
  let height = 0
  while (count < remainingRows && count < MAX_ROWS_PER_PAGE) {
    const add = addedHeight(count)
    if (height + add > viewport) break
    height += add
    count += 1
  }

  // Xét phương án lấy thêm 1 hàng: tràn nhẹ có thể tốt hơn hở trống.
  const gapLeft = viewport - height
  const overflow = height + addedHeight(count) - viewport
  if (count > 0 && count < remainingRows && count < MAX_ROWS_PER_PAGE && overflow < gapLeft) {
    height += addedHeight(count)
    count += 1
  }

  // Hàng cao hơn viewport → một mình 1 trang (không trang rỗng).
  if (count === 0) count = 1
  return count
}

/**
 * Chia mảng `items` thành các trang theo **HÀNG** của một grid N CỘT.
 *
 * ## VÌ SAO CẦN HÀM NÀY
 *
 * `chunkByHeight` chỉ biết CHIỀU CAO, không biết SỐ CỘT → ranh giới trang có
 * thể rơi giữa 1 hàng (vd 5 item, grid 3 cột → trang 1 vẽ 3 card, trang 2 vẽ
 * 2 card dở). Mỗi trang là 1 `<section>` riêng nên hàng dở cuối trang N dính
 * sát hàng đầu trang N+1 → các trang trông chắn vào nhau thành lưới méo mó.
 *
 * Hàm này giữ **hàng không bao giờ bị cắt đôi**: 1 trang = số nguyên HÀNG ×
 * số CỘT item. Số hàng mỗi trang vẫn suy ra từ viewport (dùng đúng heuristic
 * tràn-vs-hở của `chunkByHeight`) → trang vẫn lấp gần đầy khung cuộn.
 *
 * ## QUY ƯỚC
 *
 * - `columns <= 0` / không hợp lệ → **fallback sang `chunkByHeight`** (hành vi
 *   cũ, dùng cho các list không phải grid).
 * - `columns === 1` + `rowGap === 0` → **tương đương `chunkByHeight`** (1 hàng
 *   = 1 item, không có gap).
 * - `options.rowsPerPage` (tuỳ chọn) → ép số hàng mỗi trang, bỏ qua việc tính
 *   theo viewport.
 *
 * @param {Array<T>} items — danh sách phẳng
 * @param {number[]} itemHeights — chiều cao từng ITEM, cùng thứ tự `items`
 * @param {number} viewportHeight — chiều cao khung cuộn (px)
 * @param {number} columns — số cột của grid
 * @param {object} [options]
 * @param {number} [options.rowGap] — khoảng cách giữa 2 hàng của grid (px)
 * @param {number} [options.pageGap] — khoảng cách giữa 2 TRANG (px)
 * @param {number} [options.rowsPerPage] — ép số hàng mỗi trang
 * @returns {Array<Array<T>>}
 * @template T
 */
export function chunkByColumns(items, itemHeights, viewportHeight, columns, options = {}) {
  const list = Array.isArray(items) ? items : []
  if (list.length === 0) return []

  const cols = Math.floor(Number(columns))
  // `columns` không hợp lệ → đường chia theo chiều cao cũ (hành vi cũ).
  if (!Number.isFinite(cols) || cols < 1) {
    return chunkByHeight(items, itemHeights, viewportHeight)
  }

  const { rowGap = 0, pageGap = 0, rowsPerPage: rowsHint } = options

  const viewport = Number(viewportHeight)
  const measured = Array.isArray(itemHeights) ? itemHeights : []

  const explicitRows = Math.floor(Number(rowsHint))
  const fixedRows =
    Number.isFinite(explicitRows) && explicitRows >= 1
      ? Math.min(explicitRows, MAX_ROWS_PER_PAGE)
      : 0

  // Đo được chiều cao item → suy ra chiều cao hàng → tính số hàng theo viewport.
  const usable =
    Number.isFinite(viewport) &&
    viewport > 0 &&
    measured.length === list.length &&
    measured.some((h) => Number.isFinite(h) && h > 0)

  const rowHeights = usable ? gridRowHeights(measured, cols) : []
  const totalRows = Math.ceil(list.length / cols)

  // Phần viewport dành cho NỘI DUNG trang (trừ khoảng cách giữa 2 trang).
  const contentViewport = Math.max(viewport - (Number(pageGap) > 0 ? Number(pageGap) : 0), 1)

  const pages = []
  let start = 0

  while (start < list.length) {
    const startRow = Math.floor(start / cols)
    const remainingRows = totalRows - startRow

    let rows
    if (fixedRows > 0) {
      rows = Math.min(fixedRows, remainingRows)
    } else if (usable) {
      rows = gridRowsForPage({
        rowHeights,
        startRow,
        remainingRows,
        viewportHeight: contentViewport,
        rowGap,
      })
    } else {
      // Chưa đo được chiều cao → fallback như `chunkByHeight` (median rồi mặc định).
      const fallback = medianHeight(measured) || DEFAULT_ROW_HEIGHT
      rows = rowsPerPage({ viewportHeight: contentViewport, rowHeight: fallback })
    }

    // 1 trang = số hàng × số cột → không bao giờ cắt đôi hàng.
    const size = Math.max(cols * rows, 1)
    pages.push(list.slice(start, start + size))
    start += size
  }

  return pages
}

/**
 * Offset (index trong list gốc) của item đầu mỗi trang.
 *
 * Caller dùng để giữ stagger animation liên tục qua các trang — nếu không,
 * mọi trang đều bắt đầu delay từ 0 → row ở trang 2 "nhảy" vào cùng lúc
 * với row 1.
 *
 * @param {Array<Array<T>>} pages
 * @returns {number[]} — `starts[i]` = index của item đầu trang `i`
 * @template T
 */
export function pageOffsets(pages) {
  if (!Array.isArray(pages)) return []
  const starts = []
  let offset = 0
  for (const page of pages) {
    starts.push(offset)
    offset += Array.isArray(page) ? page.length : 0
  }
  return starts
}
