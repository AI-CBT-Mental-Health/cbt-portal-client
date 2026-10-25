/**
 * @file chunkRows — chia danh sách thành các "trang" cho ScrollView.
 *
 * ## MÔ HÌNH: 1 TRANG = LẤP ĐẦY VIEWPORT, ROW KHÔNG BỊ CẮT
 *
 * Danh sách trong portal là **row ngang** (bảng: avatar + tên + PHQ-9 + CTA),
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
    if (
      count > 0 &&
      count < MAX_ROWS_PER_PAGE &&
      start + count < list.length &&
      overflow < gap
    ) {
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
