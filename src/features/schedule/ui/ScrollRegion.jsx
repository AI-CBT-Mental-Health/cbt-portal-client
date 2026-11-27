/**
 * @file ScrollRegion — vùng cuộn có chiều cao giới hạn cho nội dung dài.
 *
 * VÌ SAO CẦN:
 * Lịch dạng tuần (17 giờ × 60px) và dạng ngày (17 giờ × 80px) cao hơn cả
 * viewport. Trước đây chúng đẩy toàn bộ trang dài ra, buộc người dùng cuộn
 * cả trang để xem từ 6h tới 22h — rất khó chịu vì thanh công cụ (Tạo buổi
 * mới, đổi view) cũng trôi mất khỏi tầm mắt.
 *
 * Nay chỉ vùng lịch cuộn; toolbar đứng yên. `maxHeight` mặc định bám theo
 * viewport để luôn vừa màn hình, không sinh thanh cuộn trang.
 *
 * VIỀN Ở ĐÂU — EDITORIAL HAIRLINE (KHÔNG BOX NẶNG):
 * Trước đây ScrollRegion có `rounded-lg border + bg-surface` (1 card đầy đủ
 * viền + nền). WeekView/MonthView/DayView bên trong lại có `rounded-lg bg-white`
 * → viền đôi, người dùng cảm giác 2 khung lồng vào nhau. Editorial pattern:
 * ScrollRegion chỉ giữ ranh giới dọc hairline `border-x border-slate-200/70`
 * (đủ để biết khi nào content cuộn) + nền trong suốt; view con tự bo nếu cần.
 *
 * ẨN THANH CUỘN MẶC ĐỊNH:
 * Lịch ngày/tuần cao hơn vùng cuộn rất nhiều, nhưng thanh cuộn (thường 15-17px)
 * chỉ dùng để chỉ ra một vị trí giữa hàng chục giờ — ít giá trị, lại làm khung
 * bị "hụt" mất một dải và khiến vùng nội dung lệch so với lề trang. Ẩn nó đi thì
 * vùng lịch gọn và cân với phần còn lại. Cuộn vẫn hoạt động bình thường (chuột,
 * bàn phím, trackpad) — `.scrollbar-hide` chỉ ẩn thanh trượt, không vô hiệu hoá
 * cuộn. Truyền `hideScrollbar={false}` nếu cần thấy thanh (ví dụ để debug).
 */

import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {import('react').ReactNode} props.children
 * @param {string} [props.maxHeight] - class height, mặc định co theo viewport
 * @param {string} [props.ariaLabel] - nhãn cho vùng (mặc định "Khu vực xem lịch")
 * @param {boolean} [props.hideScrollbar] - ẩn thanh cuộn (mặc định true)
 * @param {string} [props.className] - class bổ sung
 */
export function ScrollRegion({
  children,
  maxHeight = 'max-h-[calc(100vh-20rem)]',
  ariaLabel = 'Khu vực xem lịch',
  hideScrollbar = true,
  className,
  scrollToEventsKey,
}) {
  const regionRef = useRef(null)
  useEffect(() => {
    if (!scrollToEventsKey) return
    const region = regionRef.current
    const events = [...region.querySelectorAll('[data-calendar-event]')]
    const positions = events
      .map((event) => Number.parseFloat(event.style.top))
      .filter(Number.isFinite)
    region.scrollTop = positions.length ? Math.max(0, Math.min(...positions) - 60) : 0
  }, [scrollToEventsKey])

  return (
    <div
      ref={regionRef}
      // `tabIndex` để vùng cuộn bằng bàn phím được (WCAG 2.1.1) — không có nó
      // thì người dùng không cuộn nổi vùng này nếu không dùng chuột. ESLint mặc
      // định cấm tabIndex trên phần tử không tương tác, nhưng `role="region"`
      // là ngoại lệ đúng cho vùng cuộn (pattern của WAI-ARIA Authoring
      // Practices, mục Scrollable Region).
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
      tabIndex={0}
      role="region"
      aria-label={ariaLabel}
      className={cn(
        hideScrollbar && 'scrollbar-hide',
        maxHeight,
        className,
        'overflow-auto overscroll-contain',
      )}
    >
      {children}
    </div>
  )
}
