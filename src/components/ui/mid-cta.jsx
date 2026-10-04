import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react'

import { SmartImage } from '@/components/ui'
import { homeImages } from '@/features/home/data/homeImages'

/**
 * @file MidCta — PHQ-9 assessment pitch: photo left, copy right, brand panel.
 *
 * Redesign note: the previous left image was `cta-left-image.png` — a 264 KB
 * cut-out sitting on a `bg-eduwell` gradient with two `DecorativeBlob`s behind
 * it. It now uses a real 960x640 photograph of someone working through the
 * assessment, and the two blobs are replaced by a single soft radial so the
 * brand panel reads as a solid surface rather than a gradient collage.
 */
export function MidCta() {
  return (
    <section
      className="relative overflow-hidden bg-teal-800 py-20"
      aria-label="Đăng ký đánh giá miễn phí"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(45rem 30rem at 15% 0%, rgba(45,212,191,0.18), transparent 60%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <SmartImage
          name="atmosphere-calm"
          className="aspect-[4/3] w-full rounded-3xl shadow-2xl ring-1 ring-white/10"
        />

        <div className="animate-fade-in-up animation-delay-200">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-50 ring-1 ring-white/20">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Miễn phí 100% · Không cần thẻ tín dụng
          </span>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl">
            Bắt đầu bằng bài đánh giá PHQ-9
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-teal-50/90">
            9 câu hỏi chuẩn quốc tế · 5 phút · Hoàn toàn ẩn danh. Nhận ngay báo cáo chi tiết
            về tình trạng sức khỏe tinh thần và gợi ý tham vấn viên phù hợp nhất với bạn.
          </p>

          <ul className="mt-6 space-y-2.5">
            {[
              'Bảo mật tuyệt đối — không lưu dữ liệu cá nhân',
              'Báo cáo PDF chi tiết qua email',
              'Ghép tham vấn viên AI tự động',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-teal-50">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-teal-300" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 font-semibold text-teal-800 shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl"
            >
              Làm bài đánh giá ngay
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/about"
              className="text-sm font-semibold text-teal-50 underline-offset-4 transition-colors hover:underline"
            >
              Tìm hiểu thêm về PHQ-9 →
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
