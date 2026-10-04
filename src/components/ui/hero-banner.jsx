import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Brain, Shield, Sparkles, Star } from 'lucide-react'

import { Badge, DecorativeBlob } from '@/components/ui'

/**
 * @file HeroBanner — 50/50 split hero với text bên trái + image bên phải
 * Pattern từ 573 EduWell main-banner + image, kết hợp Counter stats từ glass card.
 */
export function HeroBanner() {
  return (
    <section className="cbt-hero relative overflow-hidden">
      {/* Decorative blobs */}
      {/* <DecorativeBlob color="primary" size="xl" position="top-right" opacity={0.18} />
      <DecorativeBlob color="secondary" size="lg" position="bottom-left" opacity={0.15} />
      <DecorativeBlob color="both" size="md" position="center" opacity={0.08} /> */}

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          {/* Left: text content */}
          <div className="animate-fade-in-up">
            <Badge variant="brand" className="mb-4 bg-white/90 text-brand-700">
              <Sparkles className="h-3 w-3" /> Nền tảng sức khỏe tinh thần #1 Việt Nam
            </Badge>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white drop-shadow-lg sm:text-5xl lg:text-6xl">
              Chăm sóc{' '}
              <span className="bg-gradient-to-r from-secondary-300 to-secondary-500 bg-clip-text text-transparent">
                sức khỏe tinh thần
              </span>{' '}
              cho mọi người Việt
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 drop-shadow">
              CBT Portal kết nối bạn với đội ngũ tham vấn viên chuyên môn cao, cung cấp các công
              cụ tự trợ giúp dựa trên liệu pháp nhận thức - hành vi (CBT) được chứng minh hiệu
              quả nhất thế giới bởi hàng nghìn nghiên cứu lâm sàng.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className="cbt-btn-pill">
                Bắt đầu miễn phí
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/counselors"
                className="cbt-btn-outline-pill border-2 border-white bg-white px-8 text-brand-700 shadow-[0_8px_30px_rgba(0,0,0,0.35)] hover:bg-brand-50 hover:text-brand-800 hover:shadow-[0_12px_40px_rgba(0,0,0,0.45)] hover:-translate-y-0.5"
              >
                Tìm tham vấn viên
              </Link>
            </div>

            {/* Trust micro-bullets */}
            <ul className="mt-8 grid grid-cols-1 gap-3 text-sm text-white/90 sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <Shield className="h-4 w-4 flex-shrink-0 text-secondary-300" />
                Bảo mật end-to-end · Nghị định 13/2023
              </li>
              <li className="flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 flex-shrink-0 text-secondary-300" />
                Tham vấn viên có chứng chỉ hành nghề
              </li>
              <li className="flex items-center gap-2">
                <Brain className="h-4 w-4 flex-shrink-0 text-secondary-300" />
                Liệu pháp CBT — khoa học & hiệu quả
              </li>
              <li className="flex items-center gap-2">
                <Star className="h-4 w-4 flex-shrink-0 fill-amber-400 text-amber-400" />
                4.8/5 từ 2,500+ thân chủ
              </li>
            </ul>
          </div>

          {/* Right: image + glass card overlay */}
          <div className="relative animate-fade-in-up animation-delay-200">
            <div className="relative">
              {/* Main hero image */}
              <div className="relative overflow-hidden rounded-3xl shadow-2xl">
                <img
                  src="/assets/573-eduwell/images/banner-right-image.png"
                  alt="CBT Portal app"
                  className="h-auto w-full object-cover"
                  width="540"
                  height="450"
                />
                {/* Subtle gradient overlay for depth */}
                {/* <div className="absolute inset-0 bg-gradient-to-tr from-brand-500/10 via-transparent to-secondary-400/15" /> */}
              </div>

              {/* Floating glass card - 1 */}
              <div className="absolute -left-4 top-1/4 hidden animate-float rounded-2xl border border-white/40 bg-white/80 p-4 shadow-glow-brand backdrop-blur-md sm:block">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white">
                    <Brain className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-xs text-[var(--color-muted)]">Điểm PHQ-9</div>
                    <div className="text-lg font-bold text-brand-700">14 → 6</div>
                  </div>
                </div>
                <div className="mt-2 text-[10px] text-[var(--color-muted)]">
                  Sau 8 tuần trị liệu
                </div>
              </div>

              {/* Floating glass card - 2 */}
              <div
                className="absolute -right-2 bottom-6 hidden animate-float rounded-2xl border border-white/40 bg-white/80 p-4 shadow-glow-brand backdrop-blur-md sm:block"
                style={{ animationDelay: '1.5s' }}
              >
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <div className="mt-1 text-xs font-semibold">"Đã thay đổi cuộc tôi"</div>
                <div className="text-[10px] text-[var(--color-muted)]">— Nguyễn M.A.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
