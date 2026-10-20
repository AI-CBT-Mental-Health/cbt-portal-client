import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SmartImage } from '@/components/ui'

/**
 * @file MidCta — PHQ-9 assessment pitch: photo trái, copy phải, light editorial.
 *
 * Redesign: từ bg-teal-800 (dark, đậm) sang bg-teal-50/40 (light, dịu).
 * Image bo nhỏ, copy gọn, CTA đậm hơn.
 */
export function MidCta() {
  return (
    <section
      className="relative overflow-hidden bg-teal-50/40 py-20 lg:py-24"
      aria-label="Đăng ký đánh giá miễn phí"
    >
      <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <SmartImage
          name="atmosphere-plants-2"
          className="aspect-[4/3] w-full rounded-lg shadow-sm ring-1 ring-slate-200/60"
        />

        <div className="animate-fade-in-up animation-delay-200">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            Miễn phí 100% · Không cần thẻ tín dụng
          </span>
          <h2
            className="text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900 lg:text-[48px]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Bắt đầu bằng
            <br />
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              bài đánh giá
            </em>{' '}
            PHQ-9.
          </h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-600">
            9 câu hỏi chuẩn quốc tế · 5 phút · Hoàn toàn ẩn danh. Nhận ngay báo cáo
            chi tiết về tình trạng sức khỏe tinh thần và gợi ý tham vấn viên phù hợp.
          </p>

          <ul className="mt-6 space-y-2.5">
            {[
              'Bảo mật tuyệt đối — không lưu dữ liệu cá nhân',
              'Báo cáo PDF chi tiết qua email',
              'Ghép tham vấn viên AI tự động',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[14px] text-slate-700">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-teal-600" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/register"
              style={{ color: '#ffffff' }}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-900 px-6 text-[15px] font-bold shadow-sm transition hover:bg-brand-700"
            >
              Làm bài đánh giá ngay
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </Link>
            <Link
              to="/about"
              className="inline-flex h-11 items-center gap-1 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900"
            >
              Tìm hiểu thêm về PHQ-9
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
