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
 * VIỀN Ở ĐÂY, KHÔNG Ở VIEW BÊN TRONG:
 * Khung (viền + bo góc + nền) thuộc về chính vùng cuộn. Trước đây viền nằm ở
 * WeekView/MonthView/DayView — nhưng các view đó cao hơn vùng cuộn, nên viền
 * trên/dưới trôi mất khi cuộn và người dùng không thấy khung bao quanh. Cùng
 * lý do, không thêm viền ở cả hai nơi để tránh viền đôi.
 *
 * ẨN THANH CUỘN MẶC ĐỊNH:
 * Lịch ngày/tuần cao hơn vùng cuộn rất nhiều, nhưng thanh cuộn (thường 15-17px)
 * chỉ dùng để chỉ ra một vị trí giữa hàng chục giờ — ít giá trị, lại làm khung
 * bị "hụt" mất một dải và khiến vùng nội dung lệch so với lề trang. Ẩn nó đi thì
 * vùng lịch gọn và cân với phần còn lại. Cuộn vẫn hoạt động bình thường (chuột,
 * bàn phím, trackpad) — `.scrollbar-hide` chỉ ẩn thanh trượt, không vô hiệu hoá
 * cuộn. Truyền `hideScrollbar={false}` nếu cần thấy thanh (ví dụ để debug).
 */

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
}) {
  return (
    <div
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
        'overflow-auto overscroll-contain rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]',
        hideScrollbar && 'scrollbar-hide',
        maxHeight,
        className,
      )}
    >
      {children}
    </div>
  )
}
