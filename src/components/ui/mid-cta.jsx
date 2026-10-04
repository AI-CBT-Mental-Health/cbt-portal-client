import { Link } from 'react-router-dom'
import { ArrowRight, Sparkles } from 'lucide-react'

import { DecorativeBlob } from '@/components/ui'

/**
 * @file MidCta — Image left + text right với gradient brand background.
 * Pattern từ 573 "Simple CTA" (cta-bg.png + cta-left-image.png).
 */
export function MidCta() {
  return (
    <section
      className="relative overflow-hidden bg-eduwell py-20"
      aria-label="Đăng ký đánh giá miễn phí"
    >
      {/* Decorative */}
      <DecorativeBlob color="secondary" size="xl" position="top-left" opacity={0.2} />
      <DecorativeBlob color="primary" size="lg" position="bottom-right" opacity={0.15} />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* Left image */}
        <div className="relative animate-fade-in-up">
          <div className="relative overflow-hidden rounded-3xl shadow-2xl">
            <img
              src="/assets/573-eduwell/images/cta-left-image.png"
              alt="Đánh giá sức khỏe tinh thần miễn phí"
              loading="lazy"
              className="h-auto w-full object-cover"
            />
          </div>
        </div>

        {/* Right text */}
        <div className="text-white animate-fade-in-up animation-delay-200">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5" />
            Miễn phí 100% · Không cần thẻ tín dụng
          </div>
          <h2 className="text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">
            Bắt đầu bằng <br />
            bài đánh giá PHQ-9
          </h2>
          <p className="mt-5 max-w-xl text-lg text-white/90">
            9 câu hỏi chuẩn quốc tế · 5 phút · Hoàn toàn ẩn danh. Nhận ngay báo cáo chi tiết
            về tình trạng sức khỏe tinh thần và gợi ý tham vấn viên phù hợp nhất với bạn.
          </p>

          <ul className="mt-6 space-y-2 text-white/95">
            <li className="flex items-center gap-2 text-sm">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs">
                ✓
              </span>
              Bảo mật tuyệt đối — không lưu dữ liệu cá nhân
            </li>
            <li className="flex items-center gap-2 text-sm">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs">
                ✓
              </span>
              Báo cáo PDF chi tiết qua email
            </li>
            <li className="flex items-center gap-2 text-sm">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-xs">
                ✓
              </span>
              Ghép tham vấn viên AI tự động
            </li>
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/register"
              style={{ color: '#1a5a5a' }}
              className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 font-semibold text-brand-700 shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl"
            >
              Làm bài đánh giá ngay
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/about"
              className="text-sm font-semibold text-white/95 underline-offset-4 transition-colors hover:underline"
            >
              Tìm hiểu thêm về PHQ-9 →
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
