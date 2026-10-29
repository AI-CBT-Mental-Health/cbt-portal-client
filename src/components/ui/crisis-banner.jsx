import { Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * @file CrisisBanner — safety-critical emergency call-out on the landing page.
 *
 * Rules this component follows:
 *  - The hotline is the primary action: large, high contrast, one tap on mobile.
 *  - The "not a substitute for emergency services" disclaimer stays visible.
 *  - It is a labelled landmark region, not `role="alert"`. `alert` makes screen
 *    readers interrupt and read the banner on every page load, which is for
 *    dynamic errors, not static help content.
 *  - Red is used for the one thing that is urgent (the 115 button). Everything
 *    else is neutral so the banner stays calm instead of alarming.
 */
export function CrisisBanner() {
  return (
    <section className="bg-red-50 py-10 sm:py-12" aria-labelledby="crisis-banner-title">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="max-w-2xl">
          <h2
            id="crisis-banner-title"
            className="text-xl font-semibold leading-snug tracking-[-0.01em] text-red-950 sm:text-2xl"
          >
            Đang trong khủng hoảng? Bạn không đơn độc.
          </h2>
          <p className="mt-2 text-base leading-relaxed text-red-900">
            Nếu bạn hoặc ai đó có ý nghĩ tự làm hại bản thân, hãy gọi ngay đường dây khẩn cấp.
            MIND không thay thế dịch vụ cấp cứu y tế.
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:flex-col lg:items-stretch">
          <a
            href="tel:115"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-red-700 px-6 text-base font-semibold text-white transition-[transform,background-color] duration-150 hover:bg-red-800 active:scale-[0.97]"
            aria-label="Gọi cấp cứu 115"
          >
            <Phone className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span className="tabular-nums">115</span>
            <span className="font-medium text-white/90">Cấp cứu</span>
          </a>
          <a
            href="tel:0984738738"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-red-700 bg-white px-6 text-base font-semibold text-red-800 transition-[transform,background-color] duration-150 hover:bg-red-100 active:scale-[0.97]"
            aria-label="Gọi tư vấn tâm lý 0984 738 738"
          >
            <Phone className="h-4 w-4" aria-hidden="true" />
            <span className="tabular-nums">0984 738 738</span>
            <span className="font-medium text-red-800/90">Tư vấn</span>
          </a>
        </div>
      </div>

      <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-6 lg:px-8">
        <Link
          to="/contact"
          className="inline-flex min-h-10 items-center text-sm font-semibold text-red-800 underline underline-offset-2 hover:text-red-950"
        >
          Xem thêm đường dây hỗ trợ khác
        </Link>
      </div>
    </section>
  )
}
