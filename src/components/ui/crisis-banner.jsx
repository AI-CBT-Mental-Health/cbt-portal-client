import { AlertTriangle, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * @file CrisisBanner — Safety-critical emergency call-out.
 *
 * Nguyên tắc UX 2026 cho mental health crisis:
 * - Phải NỔI BẬT (đỏ) nhưng không gây hoảng loạn (gradient/warm tone là dư).
 * - Hotline PHẢI là CTA chính — lớn, dễ bấm, font đậm.
 * - Disclaimer "không thay thế dịch vụ cấp cứu" PHẢI rõ.
 * - Editorial style: solid bg-red-50, border-l-4 border-red-600, không shadow đậm.
 */
export function CrisisBanner() {
  return (
    <section
      className="border-y border-red-200 bg-red-50"
      role="alert"
      aria-label="Khẩn cấp"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 border-l-4 border-red-600 py-6 pl-5 sm:flex-row sm:items-start sm:gap-8 sm:py-7 sm:pl-6 lg:pl-8">
          {/* Icon */}
          <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-red-600 text-white">
            <AlertTriangle className="h-4.5 w-4.5" strokeWidth={2.5} aria-hidden="true" />
          </div>

          {/* Copy + disclaimer */}
          <div className="flex-1">
            <h3
              className="text-base font-semibold leading-snug text-red-900 sm:text-lg"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Đang trong khủng hoảng? Bạn không đơn độn.
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-red-800">
              Nếu bạn hoặc ai đó có ý nghĩ tự làm hại bản thân, hãy gọi NGAY đường dây
              khẩn cấp. MIND không thay thế dịch vụ cấp cứu y tế.
            </p>
          </div>

          {/* Hotline CTAs */}
          <div className="flex flex-col gap-2 sm:items-end">
            <a
              href="tel:115"
              style={{ color: '#ffffff' }}
              className="inline-flex h-12 items-center gap-3 rounded-md bg-red-600 px-5 text-[15px] font-bold shadow-sm transition-colors hover:bg-red-700"
              aria-label="Gọi cấp cứu 115"
            >
              <Phone className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              <span>
                115 <span className="font-medium text-white/85">· Cấp cứu</span>
              </span>
            </a>
            <a
              href="tel:0984738738"
              style={{ color: '#b91c1c' }}
              className="inline-flex h-10 items-center gap-2 rounded-md border border-red-600 bg-white px-4 text-sm font-semibold transition-colors hover:bg-red-50"
              aria-label="Gọi tư vấn tâm lý 0984 738 738"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>0984 738 738</span>
              <span className="text-xs font-normal text-red-700/80">· Tư vấn</span>
            </a>
            <Link
              to="/contact"
              className="text-xs font-medium text-red-700 underline-offset-2 hover:underline"
            >
              Xem thêm đường dây hỗ trợ khác →
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
