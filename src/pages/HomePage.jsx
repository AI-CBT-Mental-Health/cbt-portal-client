import { ArrowRight, Phone, Mail, MapPin } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  CoursesTabs,
  CrisisBanner,
  FaqAccordion,
  HowItWorks,
  MidCta,
  NewsletterForm,
  ServicesGrid,
  TeamGrid,
  TestimonialsCarousel,
  VideoPlayer,
} from '@/components/ui'
import { EditorialKeyframes } from '@/components/ui/editorial'

export function HomePage() {
  return (
    <>
      <EditorialKeyframes />

      {/* Hero — magazine style: rộng hơn, headline 72px, lead prose bên phải.
          Background: /images/home/atmosphere-plants-2.jpg — ảnh phòng khách nhiều
          cây xanh, ngang rộng hợp banner + thoáng nên chữ đọc rõ qua scrim. */}
      <section
        id="home-editorial-hero"
        className="relative overflow-hidden border-b border-slate-200"
        style={{
          backgroundImage: 'url(/images/home/atmosphere-plants-2.jpg)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}

      >
        {/* Scrim trắng + gradient trái→phải để giữ contrast cho chữ bên trái (heading)
            trong khi vẫn show ảnh rõ về phía phải (lead prose) */}
        <div
          className="absolute inset-0"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(90deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.7) 45%, rgba(255,255,255,0.35) 100%)',
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-7">
            <div className="mb-4 inline-flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Đang hoạt động · 12,847 người dùng
            </div>
            <h1
              className="text-[64px] font-medium leading-[0.95] tracking-[-0.025em] text-slate-900 lg:text-[80px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Sức khỏe
              <br />
              tinh thần —{' '}
              <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                không
              </em>{' '}
              xa xôi.
            </h1>
          </div>
          <div className="ed-fade flex flex-col justify-end lg:col-span-5" style={{ animationDelay: '160ms' }}>
            <p
              className="text-[20px] leading-[1.55] text-slate-700"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              MIND đưa trị liệu nhận thức hành vi (CBT) — phương pháp đã qua hàng
              nghìn thử nghiệm lâm sàng — đến gần hơn với người Việt. Không qua
              loa, không quảng cáo đường. Chỉ một cú click.
            </p>
            <div className="mt-8 flex items-center gap-3">
              <Link
                to="/register"
                style={{ color: '#ffffff' }}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-900 px-6 text-[15px] font-bold shadow-sm transition hover:bg-brand-700"
              >
                Bắt đầu miễn phí
                <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
              </Link>
              <Link
                to="/about"
                className="inline-flex h-11 items-center gap-1 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900"
              >
                Câu chuyện của chúng tôi
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Stat strip — full bleed, không border bên dưới, dark background ngắt nhịp */}
      <section className="bg-slate-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-y-10 px-4 py-14 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { v: '12,847', l: 'Người dùng' },
            { v: '480+', l: 'Tham vấn viên' },
            { v: '94%', l: 'Cải thiện PHQ-9' },
            { v: '24/7', l: 'Hỗ trợ trực tuyến' },
          ].map((s) => (
            <div key={s.l} className="text-center">
              <div
                className="text-[52px] font-medium leading-none tracking-[-0.02em]"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {s.v}
              </div>
              <div className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-white/60">
                {s.l}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* How it works — full-width riêng, 4 cards đủ chỗ */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28 lg:px-8">
          <div className="ed-rise mb-12 max-w-2xl">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Quy trình
            </div>
            <h2
              className="mt-2 text-[40px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900 lg:text-[48px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Bốn bước.
              <br />
              <em className="italic text-slate-500">Không cần biết gì trước.</em>
            </h2>
            <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
              Hầu hết người dùng hoàn tất đánh giá đầu tiên trong 12 phút. Sau
              đó, hệ thống gợi ý 3 tham vấn viên phù hợp — bạn chọn người mình
              thấy dễ nói chuyện nhất.
            </p>
          </div>
          <HowItWorks />
        </div>
      </section>

      {/* Services — component tự render section, không wrap */}
      <ServicesGrid />

      {/* MidCta full-bleed image */}
      <MidCta />

      {/* Programs — component tự render section */}
      <CoursesTabs />

      {/* Team — component tự render section */}
      <TeamGrid />

      {/* Testimonials — component tự render section */}
      <TestimonialsCarousel />

      {/* Video — component tự render heading + section */}
      <VideoPlayer />

      {/* FAQ — component tự render heading + section */}
      <section className="border-b border-slate-200 bg-slate-50/40">
        <div className="py-20 lg:py-28">
          <FaqAccordion />
        </div>
      </section>

      {/* Crisis — full-width block, no card */}
      <CrisisBanner />

      {/* Newsletter — single line, prose ngắn */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
          <h2
            className="text-[36px] font-medium leading-[1.1] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Một email mỗi thứ Hai.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600">
            Bài viết chuyên môn, không spam, hủy bất kỳ lúc nào.
          </p>
          <div className="mt-8">
            <NewsletterForm />
          </div>
        </div>
      </section>

      {/* Final — asymmetric 2-col, contact trái, CTA phải */}
      <section className="border-b border-slate-900 bg-slate-900 py-20 text-white">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-5">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/50">
              Liên hệ trực tiếp
            </div>
            <ul className="mt-6 space-y-4 text-[14px]">
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 text-white/60" />
                <div>
                  <div className="font-medium">Hotline 24/7</div>
                  <a
                    href="tel:19006868"
                    className="text-[20px] font-medium text-white transition hover:text-emerald-300"
                    style={{ fontFamily: 'var(--font-serif)' }}
                  >
                    1900 6868
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-white/60" />
                <div>
                  <div className="font-medium">Email</div>
                  <a
                    href="mailto:hello@mind.vn"
                    className="text-white transition hover:text-emerald-300"
                  >
                    hello@mind.vn
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 text-white/60" />
                <div>
                  <div className="font-medium">Văn phòng</div>
                  <div className="text-white/80">Tầng 5, Hapro Building, 11B Cát Linh, Hà Nội</div>
                </div>
              </li>
            </ul>
          </div>
          <div className="ed-fade flex flex-col justify-center lg:col-span-7" style={{ animationDelay: '120ms' }}>
            <h2
              className="text-[56px] font-medium leading-[0.95] tracking-[-0.025em] text-white"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Sẵn sàng bắt đầu?
            </h2>
            <p className="mt-4 max-w-md text-[16px] leading-relaxed text-white/70">
              Đăng ký — làm bài PHQ-9 — nhận gợi ý tham vấn viên. Mất khoảng 5
              phút.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/register"
                style={{ color: '#0f172a' }}
                className="inline-flex h-12 items-center gap-2 bg-white px-7 text-[14px] font-semibold transition hover:bg-emerald-300"
              >
                Tạo tài khoản <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/contact"
                className="inline-flex h-12 items-center gap-2 border border-white/30 px-6 text-[14px] font-medium text-white transition hover:border-white"
              >
                Nói chuyện với tư vấn
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
