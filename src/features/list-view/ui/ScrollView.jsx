import { Children, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { chunkByColumns, chunkByHeight, pageOffsets } from '../domain/chunkRows'
import { measureGridItems } from '../domain/gridMetrics'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Khoảng cách giữa 2 TRANG (px) — chỉ dùng ở chế độ grid (`columns` được set).
 *
 * 24px = `gap-6` của grid → nhịp giống hệt khoảng cách giữa 2 hàng trong cùng
 * 1 trang, nên khi cuộn qua ranh giới trang, người dùng không thấy "vết cắt".
 */
const PAGE_GAP_PX = 24

/**
 * @file ScrollView — khung cuộn dọc có phân trang bằng CSS Scroll Snap.
 *
 * ## MỤC TIÊU: CUỘN NHƯ MỘT TRANG, KHÔNG PHẢI NHƯ MỘT KHUM
 *
 * `max-h + overflow-y-auto` (cách cũ) chỉ là cuộn trong 1 khum: nội dung bị
 * cắt ở giữa, không có "trang", không có điểm dừng. ScrollView thay bằng mô
 * hình **trang** — mỗi lần cuộn, khung tự "hút" và dừng đúng đầu 1 trang.
 *
 * ```
 *   ┌─────────────────────────┐
 *   │ row1  row2  row3       │  ← trang 1
 *   ├─────────────────────────┤  ← điểm neo (snap)
 *   │ row4  row5  row6       │  ← trang 2
 *   └─────────────────────────┘
 * ```
 *
 * ## 1 TRANG = LẤP ĐẦY VIEWPORT, NHƯNG ROW KHÔNG BỊ CẮT
 *
 * Trang được chia theo **TỔNG CHIỀU CAO THẬT** của các row đã đo, không theo
 * `floor(viewport / rowHeight)`.
 *
 * Vì sao không chia theo số row: giả định mọi row cao bằng nhau là sai. Row
 * 81px trong viewport 640px → `floor(640/81) = 7` row = 567px → hở 73px trống
 * giữa trang. Row 135px → hở 100px. Trang không lấp đầy → nhìn như lỗi.
 *
 * Cách đúng: cộng dồn chiều cao từng row cho tới khi chạm viewport. Trang
 * lấp gần đầy, không row nào bị cắt (xem `chunkRows.js`).
 *
 * ## TRANG GIỮ CHIỀU CAO THEO CONTENT THẬT
 *
 * Trang KHÔNG được đệm `min-height: 100%`. Nếu đệm, mọi trang cao đúng 1 khung
 * cuộn → giữa content thật (vd 567px) và đầu trang sau xuất hiện khoảng trắng
 * trơn, trông như lỗi render.
 *
 * Vì vậy component chia trang theo **tổng chiều cao thật** sao cho mỗi trang
 * lấp gần đầy viewport, và giữ chiều cao theo content — không đệm, không hở.
 *
 * Kết hợp với `snap-proximity` (thay vì `mandatory`), cuộn tới đáy vẫn tự
 * nhiên, không bị "dính" giữa chừng.
 *
 * ## CẤU TRÚC CSS
 *
 * ```
 * .scroll-container {            // component cha
 *   height: <cố định>;
 *   overflow-y: scroll;
 *   scroll-snap-type: y proximity;
 *   scroll-behavior: smooth;
 * }
 * .scroll-page {                // component con — 1 trang
 *   scroll-snap-align: start;   // điểm neo
 * }
 * ```
 *
 * Không có `min-height` cho `.scroll-page` — xem mục "TRANG GIỮ CHIỀU CAO THEO
 * CONTENT THẬT".
 *
 * ## VÌ SAO CHIỀU CAO CỐ ĐỊNH, KHÔNG PHẢI `max-h`
 *
 * `max-h` → khung phình theo nội dung → mỗi "trang" dài hơn 1 màn hình → cơ
 * chế snap vô nghĩa. `height` cố định là điều kiện để snap hoạt động.
 *
 * ## `proximity` AN TOÀN HƠN `mandatory`
 *
 * `mandatory` bắt buộc dừng ở điểm neo. Nếu 1 trang CAO HƠN khung cuộn (row
 * đo sai, hoặc row cao bất thường), phần dưới của trang sẽ không bao giờ
 * cuộn tới được → người dùng không đọc được nội dung đó.
 *
 * `proximity` chỉ "hút" khi còn gần điểm neo → nội dung dài vẫn cuộn tới hết
 * được, nhưng cuộn ngắn vẫn có cảm giác dừng ở trang.
 *
 * ## INTERSECTION OBSERVER
 *
 * 2 việc:
 *  1. **Lazy load** — sentinel ở cuối khung → khi lọt vào vùng prefetch (1
 *     viewport phía trên) thì gọi `onLoadMore` → trang kế tiếp sẵn sàng trước
 *     khi người dùng tới.
 *  2. **Trang đang xem** — báo `onPageChange` để điều khiển pagination dots.
 *
 * @example
 *   <ScrollView label="Danh sách bệnh nhân" onLoadMore={fetchNextPage} hasMore>
 *     {rows}
 *   </ScrollView>
 */
export function ScrollView({
  /** Nhãn vùng cuộn (cho screen reader). */
  label,
  /** Chiều cao khung cuộn — CSS length ('70vh', '480px'…). Mặc định bám viewport. */
  height = 'min(70vh, 640px)',
  /** Danh sách phẳng các row — component tự chia thành các trang. */
  items = [],
  /** Render 1 trang. Nhận mảng row của trang đó + index gốc của row đầu trang. */
  renderPage,
  /** Gọi khi cần tải trang kế tiếp (cursor pagination). */
  onLoadMore,
  /** Còn dữ liệu để tải không — false → không gọi `onLoadMore`. */
  hasMore = false,
  /** Đang tải trang kế tiếp — hiện skeleton ở cuối list. */
  isLoadingMore = false,
  /** Báo trang đang xem (0-based). */
  onPageChange,
  /** Render loading ở cuối list. */
  loadingFallback = null,
  /**
   * Hiện pagination dots bên cạnh khung cuộn.
   *
   * Mặc định `false` — phần lớn list trong app là 1 trang duy nhất, hiện dots
   * cho chúng chỉ là rác. Bật khi list thực sự có nhiều trang (cuộn kiểu TikTok).
   */
  showPageDots = false,
  /** CSS selector tìm 1 row để đo chiều cao. Mặc định tự dò `[data-scrollview-row]` rồi `li`. */
  rowSelector,
  /**
   * SỐ CỘT của grid mà list này render — bật chế độ "chia trang theo hàng".
   *
   * ## VÌ SAO CẦN
   *
   * Mặc định `ScrollView` chia trang theo **TỔNG CHIỀU CAO** — hợp với list
   * dạng hàng ngang (bệnh nhân, thông báo, hội thoại). Nhưng nếu `renderPage`
   * vẽ một **GRID N cột**, ranh giới trang có thể rơi giữa 1 hàng: vd 5 card
   * trong grid 3 cột → trang 1 vẽ 3 card, trang 2 vẽ 2 card dở. Thêm nữa mỗi
   * trang là 1 `<section>` riêng nên hàng dở cuối trang N dính sát hàng đầu
   * trang N+1 → các trang trông chắn vào nhau thành 1 lưới méo mó.
   *
   * Khi `columns` được set, `ScrollView` chia trang theo **bội số của số cột**
   * → 1 hàng grid không bao giờ bị cắt đôi giữa 2 trang.
   *
   * ## CÁCH DÙNG
   *
   * Caller biết breakpoint hiện tại → truyền số cột HIỆU LỰC. Dùng hook
   * `useGridColumns({ sm: 1, md: 2, lg: 3 })` để lấy số cột theo media query
   * (phải khớp với class `md:grid-cols-2 lg:grid-cols-3` mà caller dùng).
   *
   * Bỏ trống (hoặc <= 0) → hành vi CŨ: chia theo chiều cao.
   */
  columns,
  /** Số hàng grid mỗi trang — bỏ trống để tự tính từ chiều cao khung cuộn. */
  rowsPerPage,
  /** Class cho container ngoài cùng. */
  className,
  /** Class cho mỗi `<section>` trang. */
  pageClassName,
  /**
   * Khoảng cách giữa 2 trang — chỉ dùng khi `columns` được set.
   *
   * `gap-6` của grid chỉ áp dụng BÊN TRONG 1 trang; giữa các trang (mỗi trang
   * là 1 `<section>`) không có gì → hàng dở cuối trang N dính sát hàng đầu
   * trang N+1. Mặc định `pb-6` (24px) cho đúng nhịp với `gap-6` của grid.
   *
   * Đặt `''` để tắt (dùng khi caller tự lo khoảng cách).
   */
  pageGapClassName = 'pb-6',
  ...props
}) {
  const containerRef = useRef(null)
  const frameRef = useRef(null)
  const probeRef = useRef(null)
  const sentinelRef = useRef(null)
  const [viewportHeight, setViewportHeight] = useState(0)
  const [activePage, setActivePage] = useState(0)

  /**
   * Chuẩn hoá `items` thành mảng phẳng.
   *
   * `items` có 2 dạng:
   *  - mảng React element (từ `EditorialRowList` truyền xuống),
   *  - mảng dữ liệu thô (vd client/counselor) — caller tự render trong
   *    `renderPage`.
   *
   * `Children.toArray` chỉ chấp nhận element, nên phải kiểm tra `Array.isArray`
   * trước — nếu không sẽ throw "Objects are not valid as a React child".
   */
  const itemList = useMemo(() => (Array.isArray(items) ? items : Children.toArray(items)), [items])

  /**
   * Đo chiều cao THẬT của từng row.
   *
   * Không dùng chiều cao trung vị để chia trang — chia theo tổng chiều cao
   * thật cho trang lấp đầy viewport, không hở trống (xem `chunkRows.js`).
   *
   * Median chỉ còn làm **fallback** khi chưa đo được (SSR/jsdom).
   */
  const [rowHeights, setRowHeights] = useState([])
  const [contentHeight, setContentHeight] = useState(0)

  /**
   * Số cột grid HIỆU LỰC — `null` khi caller không dùng chế độ grid.
   *
   * Giá trị không hợp lệ (<= 0, NaN) → `null` → dùng đường chia theo chiều
   * cao cũ, giữ nguyên hành vi cho các list không phải grid.
   */
  const gridColumns = useMemo(() => {
    const cols = Math.floor(Number(columns))
    if (!Number.isFinite(cols) || cols < 1) return null
    return cols
  }, [columns])

  /**
   * Khoảng cách giữa 2 hàng của grid (px) — đo từ CSS `row-gap`.
   *
   * Khoảng cách này chiếm chỗ trong viewport → phải trừ ra khi tính "số hàng
   * lấp đầy khung cuộn", nếu không trang sẽ tràn.
   */
  const [gridRowGap, setGridRowGap] = useState(0)

  const measureRows = useCallback(() => {
    const container = containerRef.current
    if (!container) return

    // Chế độ GRID: đo chiều cao từng ITEM của grid + `row-gap`.
    // Đo trực tiếp từ grid container (không đo `[data-scrollview-row]`/`li` —
    // card trong grid không phải row dọc nên chiều cao đó không đại diện cho
    // chiều cao hàng).
    if (gridColumns !== null) {
      const { heights, rowGap } = measureGridItems(container, gridColumns)
      if (rowGap !== gridRowGap) setGridRowGap(rowGap)
      setRowHeights((prev) => {
        if (prev.length === heights.length && prev.every((h, i) => h === heights[i])) {
          return prev
        }
        return heights
      })
      return
    }

    const rows = rowSelector
      ? Array.from(container.querySelectorAll(rowSelector))
      : Array.from(container.querySelectorAll('[data-scrollview-row], li'))
    if (rows.length === 0) return
    const heights = rows.map((row) => row.getBoundingClientRect().height)
    setRowHeights((prev) => {
      // Chỉ set lại khi thực sự khác → tránh re-render vô ích.
      if (prev.length === heights.length && prev.every((h, i) => h === heights[i])) {
        return prev
      }
      return heights
    })
  }, [rowSelector, gridColumns, gridRowGap])

  /** Đo chiều cao khung cuộn đích — cần để tính số row/trang. */
  const measureViewport = useCallback(() => {
    // Đo trên phần tử "probe" cao đúng bằng `height` yêu cầu: đo frame thì
    // khi nội dung ngắn (frame đang `auto`) sẽ ra chiều cao nội dung → không
    // bao giờ phát hiện nội dung đã dài trở lại.
    const probe = probeRef.current
    if (!probe) return
    const measured = probe.getBoundingClientRect().height
    if (measured > 0) setViewportHeight(measured)
  }, [])

  /**
   * Tổng chiều cao nội dung thật — cộng `scrollHeight` từng trang.
   *
   * Đúng kể cả khi frame đã co về `auto`, nên phát hiện được chiều ngược lại
   * (nội dung dài lên sau khi lọc).
   */
  const measureContent = useCallback(() => {
    const container = containerRef.current
    if (!container) return
    let total = 0
    container.querySelectorAll('[data-scrollview-page]').forEach((el) => {
      total += el.scrollHeight
    })
    setContentHeight((prev) => (Math.abs(prev - total) < 1 ? prev : total))
  }, [])

  // Đo lại mỗi khi danh sách đổi (row mới có thể khác chiều cao).
  useLayoutEffect(() => {
    measureRows()
    measureViewport()
    measureContent()
  }, [measureRows, measureViewport, measureContent, itemList.length])

  // ResizeObserver: đổi kích thước cửa sổ → tính lại chunk + căn trang hiện tại.
  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return undefined

    const observer = new ResizeObserver(() => {
      measureViewport()
      measureRows()
      measureContent()
    })
    observer.observe(container)
    return () => observer.disconnect()
  }, [measureViewport, measureRows, measureContent])

  /**
   * Các trang.
   *
   * - Không có `columns` → chia theo **TỔNG CHIỀU CAO** thật (hành vi cũ):
   *   trang lấp gần đầy viewport, không hở trống, chỉ trang cuối ngắn hơn.
   * - Có `columns` → chia theo **HÀNG**: 1 trang = số nguyên hàng × số cột →
   *   hàng grid không bao giờ bị cắt đôi giữa 2 trang. Số hàng mỗi trang vẫn
   *   tính từ chiều cao khung cuộn (heuristic tràn-vs-hở giống hành vi cũ).
   */
  const pages = useMemo(() => {
    if (gridColumns === null) {
      return chunkByHeight(itemList, rowHeights, viewportHeight)
    }
    return chunkByColumns(itemList, rowHeights, viewportHeight, gridColumns, {
      rowGap: gridRowGap,
      pageGap: PAGE_GAP_PX,
      rowsPerPage,
    })
  }, [itemList, rowHeights, viewportHeight, gridColumns, gridRowGap, rowsPerPage])

  /** Index gốc của item đầu mỗi trang — giữ stagger liên tục qua các trang. */
  const offsets = useMemo(() => pageOffsets(pages), [pages])

  /**
   * Nội dung ngắn hơn khung → KHÔNG bật khung cuộn cố định.
   *
   * Khung cuộn cao cố định chỉ có ý nghĩa khi có nhiều trang để snap. Với list
   * 1–2 row, giữ khung 640px nghĩa là phần dưới nội dung là một mảng trắng
   * lớn — đúng lỗi UI mà ScrollView phải tránh.
   *
   * `hasMore`/`isLoadingMore` phải xét trước: khi còn dữ liệu chưa tải thì
   * không thể kết luận nội dung ngắn.
   */
  const isShortContent =
    !hasMore &&
    !isLoadingMore &&
    viewportHeight > 0 &&
    contentHeight > 0 &&
    contentHeight <= viewportHeight

  /**
   * Gọi khi sentinel lọt vào vùng prefetch → tải trang kế tiếp.
   *
   * Ref được đồng bộ trong effect (không gán trong render) để tuân thủ
   * `react-hooks/refs`; effect đồng bộ khai báo TRƯỚC effect observer nên
   * callback luôn thấy `onLoadMore` mới nhất.
   *
   * `hasMore` / `isLoadingMore` cũng đọc từ ref — nếu đọc closure, observer
   * giữ giá trị cũ cho tới lần render sau → có thể gọi `onLoadMore` 2 lần
   * liên tiếp khi sentinel vẫn còn trong vùng prefetch.
   */
  const loadMoreRef = useRef(onLoadMore)
  const hasMoreRef = useRef(hasMore)
  const isLoadingMoreRef = useRef(isLoadingMore)

  useEffect(() => {
    loadMoreRef.current = onLoadMore
  }, [onLoadMore])

  useEffect(() => {
    hasMoreRef.current = hasMore
    isLoadingMoreRef.current = isLoadingMore
  }, [hasMore, isLoadingMore])

  useEffect(() => {
    const sentinel = sentinelRef.current
    const container = containerRef.current
    if (!sentinel || !container || typeof IntersectionObserver === 'undefined') return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          if (!hasMoreRef.current || isLoadingMoreRef.current) continue
          loadMoreRef.current?.()
        }
      },
      { root: isShortContent ? null : container, rootMargin: '100% 0px 0px 0px', threshold: 0 },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [pages.length, isShortContent])

  /** Báo trang đang xem ra ngoài (pagination dots). */
  const onPageChangeRef = useRef(onPageChange)
  const activePageRef = useRef(0)

  useEffect(() => {
    onPageChangeRef.current = onPageChange
  }, [onPageChange])

  useEffect(() => {
    const container = containerRef.current
    if (!container || typeof IntersectionObserver === 'undefined') return undefined

    const sections = container.querySelectorAll('[data-scrollview-page]')
    if (sections.length === 0) return undefined

    const observer = new IntersectionObserver(
      (entries) => {
        // Trang chiếm nhiều diện tích nhất trong khung = trang đang xem.
        let best = null
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          if (!best || entry.intersectionRatio > best.intersectionRatio) best = entry
        }
        if (!best?.target) return
        const index = Number(best.target.getAttribute('data-scrollview-page'))
        if (!Number.isFinite(index)) return
        if (index === activePageRef.current) return
        activePageRef.current = index
        setActivePage(index)
        // Gọi callback ngoài state updater — updater có side-effect sẽ bị
        // gọi 2 lần dưới React StrictMode.
        onPageChangeRef.current?.(index)
      },
      { root: container, threshold: [0.25, 0.5, 0.75, 1] },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [pages.length])

  /** Nhảy tới đầu trang (dots). */
  const handlePageChange = useCallback((index) => {
    const container = containerRef.current
    const section = container?.querySelector(`[data-scrollview-page="${index}"]`)
    if (!container || !section) return
    // `scroll-behavior: smooth` trên container → cuộn mượt tới đầu trang.
    container.scrollTo({ top: section.offsetTop, behavior: 'smooth' })
  }, [])

  /**
   * Sentinel đặt trong trang cuối → không làm tăng chiều cao cuộn được.
   *
   * `aria-hidden` chỉ áp lên phần rỗng của sentinel; `loadingFallback` nằm
   * NGOÀI phần ẩn và có `role="status"` để screen reader đọc được trạng thái
   * đang tải (nếu ẩn luôn fallback thì AT không biết list đang tải trang kế).
   */
  const sentinel = hasMore ? (
    <div ref={sentinelRef} data-testid="scroll-view-sentinel">
      <div aria-hidden="true" />
      {isLoadingMore && (
        <div role="status" aria-live="polite">
          {loadingFallback}
        </div>
      )}
    </div>
  ) : null

  const lastPageIndex = pages.length - 1

  return (
    <div
      ref={frameRef}
      className={cn('relative', className)}
      style={{ height: isShortContent ? 'auto' : height }}
      data-testid="scroll-view-frame"
    >
      <div
        ref={containerRef}
        role="region"
        aria-label={label}
        // Vùng cuộn bằng bàn phím (WCAG 2.1.1) — `role="region"` là ngoại lệ
        // hợp lệ cho tabIndex theo WAI-ARIA Authoring Practices.
        // Nội dung ngắn thì không có vùng cuộn → bỏ tabIndex khỏi tab order.
        {...(isShortContent ? {} : { tabIndex: 0 })}
        data-testid="scroll-view"
        className={cn(
          isShortContent
            ? 'overflow-visible'
            : 'h-full overflow-y-auto overscroll-contain scroll-smooth ed-scroll-sm',
          // Scroll snap dọc: `snap-y` + `snap-proximity` → chỉ "hút" khi đang
          // gần điểm neo. `mandatory` sẽ "dính" người dùng vào trang đang
          // xem kể cả khi trang đó cao hơn khung cuộn → mất nội dung.
          !isShortContent && 'snap-y snap-proximity',
        )}
        // `...props` đặt sau `className` để caller vẫn ghi đè được class.
        // `style` của caller áp lên vùng cuộn, KHÔNG lên frame — chiều cao
        // cố định của frame (`style={{ height }}` ở trên) là điều kiện để
        // scroll-snap hoạt động nên không được caller vô tình ghi đè.
        {...props}
      >
        {pages.map((pageItems, pageIndex) => (
          <section
            key={pageIndex}
            data-scrollview-page={pageIndex}
            data-testid="scroll-view-page"
            // `pageGapClassName` chỉ áp khi đang ở chế độ grid (`columns` được
            // set) — các list thường giữ nguyên hành vi cũ (byte-identical).
            className={cn('snap-start', gridColumns !== null && pageGapClassName, pageClassName)}
          >
            {renderPage ? renderPage(pageItems, pageIndex, offsets[pageIndex]) : pageItems}
            {pageIndex === lastPageIndex && sentinel}
          </section>
        ))}

        {/* List rỗng → sentinel nằm ngoài để vẫn kích hoạt tải trang đầu. */}
        {pages.length === 0 && sentinel}
      </div>

      {/* Phần tử đo: cao đúng bằng `height` yêu cầu, không chiếm chỗ.
          `measureViewport` đọc chiều cao từ đây thay vì từ frame (frame có
          thể đang `auto` khi nội dung ngắn → tự đo ra chính nó). */}
      <div
        ref={probeRef}
        aria-hidden="true"
        data-testid="scroll-view-probe"
        className="pointer-events-none invisible absolute left-0 top-0 w-full"
        style={{ height }}
      />

      {/* Nút trang — điều khiển bằng chuột cho người không muốn cuộn dài.
       *
       * Nhóm có `role="group"` + nhãn để screen reader đọc được đây là bộ
       * chuyển trang; các nút KHÔNG bị loại khỏi tab order — một widget nhìn
       * thấy được mà không dùng được bằng bàn phím là trải nghiệm lỗi. */}
      {showPageDots && pages.length > 1 && (
        <div
          role="group"
          aria-label="Chuyển trang"
          className="pointer-events-none absolute right-2 top-1/2 flex -translate-y-1/2 flex-col gap-1.5"
          data-testid="scroll-view-dots"
        >
          {pages.map((_, index) => (
            <Button
              key={index}
              variant="ghost"
              aria-label={`Đến trang ${index + 1}`}
              // Trạng thái trang hiện tại phải có `aria-current` — chỉ dùng
              // màu sắc thì screen reader không đọc được trạng thái này.
              aria-current={index === activePage ? 'true' : undefined}
              onClick={() => handlePageChange(index)}
              className={cn(
                'pointer-events-auto h-1.5 w-1.5 rounded-full p-0',
                index === activePage
                  ? 'bg-slate-900 hover:bg-slate-900'
                  : 'bg-slate-300 hover:bg-slate-500',
              )}
            />
          ))}
        </div>
      )}
    </div>
  )
}
