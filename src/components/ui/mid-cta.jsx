import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SmartImage } from '@/components/ui'

/**
 * @file MidCta — PHQ-9 assessment pitch: photo left, copy right.
 *
 * Redesign: serif + gradient-clipped headline replaced by a bold sans heading
 * with a solid brand emphasis; the uppercase pill badge became a plain
 * sentence-case line; buttons follow the shared pill CTA (min 48px tall,
 * press feedback). Absolute privacy claims ("không lưu dữ liệu cá nhân") were
 * replaced with the compliance statement already used in the site footer.
 */
const BENEFITS = [
  'Dữ liệu được bảo mật theo NĐ 13/2023',
  'Báo cáo chi tiết sau khi hoàn thành',
  'Gợi ý tham vấn viên phù hợp với kết quả',
]

export function MidCta() {
  return (
    <section className="bg-white py-20 lg:py-28" aria-labelledby="mid-cta-title">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <SmartImage
          name="atmosphere-plants-2"
          className="aspect-[4/3] w-full rounded-3xl shadow-lg ring-1 ring-slate-900/5"
        />

        <div>
          <p className="text-sm font-semibold text-brand-700">
            Miễn phí, không cần thẻ tín dụng
          </p>
          <h2
            id="mid-cta-title"
            className="mt-2 text-balance text-4xl font-bold leading-[1.08] tracking-[-0.03em] text-slate-900 lg:text-5xl"
          >
            Bắt đầu bằng <em className="not-italic text-brand-600">bài đánh giá PHQ-9.</em>
          </h2>
          <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-600">
            9 câu hỏi theo thang đo quốc tế, khoảng 5 phút. Bạn nhận ngay báo cáo về tình trạng
            sức khỏe tinh thần của mình.
          </p>

          <ul className="mt-6 space-y-3">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-base text-slate-700">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-brand-600"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-base font-semibold text-white shadow-glow-brand transition-[transform,background-color,box-shadow] duration-150 hover:bg-brand-700 active:scale-[0.97]"
            >
              Làm bài đánh giá
              <ArrowRight
                className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                strokeWidth={2.5}
                aria-hidden="true"
              />
            </Link>
            <Link
              to="/about"
              className="inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-brand-700 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]"
            >
              PHQ-9 là gì?
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
