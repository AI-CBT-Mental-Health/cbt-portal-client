import { AlertTriangle, PhoneCall } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * Cảnh báo hỗ trợ khẩn cấp.
 *
 * Nguyên tắc: KHÔNG chặn chăm sóc và KHÔNG xoá intake. Người dùng vẫn
 * hoàn tất đánh giá, vẫn thấy bản nháp 5P, vẫn tới trang tham vấn viên —
 * chỉ kèm thêm lời nhắc gọi 115 và các đường hỗ trợ.
 *
 * @param {{ className?: string }} props
 */
export function UrgentHelpNotice({ className = '' }) {
  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-rose-900 ${className}`}
    >
      <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
      <div className="text-[15px] leading-relaxed">
        <p className="text-[17px] font-semibold">Bạn có thể cần hỗ trợ ngay lúc này.</p>
        <p className="mt-1">
          Nếu bạn đang ở trong nguy hiểm tức thì, hãy gọi{' '}
          <a
            href="tel:115"
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-2"
          >
            <PhoneCall className="h-4 w-4" aria-hidden="true" />
            115
          </a>{' '}
          (cấp cứu y tế) hoặc{' '}
          <a href="tel:111" className="font-semibold underline underline-offset-2">
            111
          </a>{' '}
          (bảo vệ trẻ em).
        </p>
        <p className="mt-1">
          Bạn vẫn có thể hoàn tất đánh giá và tìm tham vấn viên. Việc đánh giá không bị dừng lại.
        </p>
        <p className="mt-1">
          <Link to="/client/crisis-support" className="font-semibold underline underline-offset-2">
            Xem các đường dây hỗ trợ khẩn cấp
          </Link>
        </p>
      </div>
    </div>
  )
}
