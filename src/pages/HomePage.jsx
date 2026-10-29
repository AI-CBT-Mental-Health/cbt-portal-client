import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'

import {
  CoursesTabs,
  CrisisBanner,
  FaqAccordion,
  HowItWorks,
  MidCta,
  ServicesGrid,
  SmartImage,
  StatsRow,
  TeamGrid,
  TestimonialsCarousel,
  VideoPlayer,
} from '@/components/ui'
import { EditorialKeyframes } from '@/components/ui/editorial'

/**
 * @file HomePage — public landing page.
 *
 * Redesign (Apple-style hierarchy):
 *  - One h1, one primary action, one quiet secondary link. Press feedback on
 *    every button (`active:scale-[0.97]`) and a 48px minimum touch target.
 *  - Removed unsourced figures ("12,847 người dùng", "94% cải thiện PHQ-9",
 *    "480+ tham vấn viên"). Real figures come from `StatsRow`, which only
 *    renders when the API returns data and always shows each source.
 *  - Removed the duplicated section headings: HowItWorks / FaqAccordion own
 *    their heading, the page no longer adds a second one on top.
 *  - Removed the newsletter block: there is no backend endpoint for it, so
 *    the form only pretended to subscribe people. Re-add `NewsletterForm`
 *    once an API exists.
 *  - Crisis help is reachable from the first screen via an anchor link.
 */

const PRIMARY_CTA =
  'group inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-base font-semibold text-white shadow-glow-brand transition-[transform,background-color,box-shadow] duration-150 hover:bg-brand-700 active:scale-[0.97]'
const SECONDARY_CTA =
  'inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-brand-700 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]'
const PRIMARY_CTA_ON_DARK =
  'group inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-slate-900 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]'
const SECONDARY_CTA_ON_DARK =
  'inline-flex min-h-12 items-center rounded-full border border-white/40 px-6 text-base font-semibold text-white transition-[transform,background-color,border-color] duration-150 hover:border-white hover:bg-white/10 active:scale-[0.97]'

export function HomePage() {
  return (
    <>
      <EditorialKeyframes />

      {/* Hero: one h1, one primary action. Crisis help is one tap away. */}
      <section aria-labelledby="home-hero-title" className="relative overflow-hidden bg-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-12 pt-12 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:pb-24 lg:pt-20">
          <div className="ed-rise lg:col-span-6">
            <p className="text-sm font-semibold text-brand-700">
              Trị liệu nhận thức hành vi (CBT) cho người Việt
            </p>
            <h1
              id="home-hero-title"
              className="mt-3 text-balance text-[length:clamp(2.5rem,5.5vw,4rem)] font-bold leading-[1.04] tracking-[-0.03em] text-slate-900"
            >
              Chăm sóc tinh thần,{' '}
              <em className="not-italic text-brand-600">dễ bắt đầu hơn bạn nghĩ.</em>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              MIND đưa CBT, phương pháp có nhiều bằng chứng nghiên cứu, đến gần hơn với bạn qua bài
              đánh giá PHQ-9, bài tập hằng ngày và tham vấn viên được kiểm chứng.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className={PRIMARY_CTA}>
                Bắt đầu miễn phí
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
              </Link>
              <Link to="/about" className={SECONDARY_CTA}>
                Tìm hiểu về MIND
              </Link>
            </div>

            <p className="mt-6 text-sm text-slate-600">
              Đang cần hỗ trợ khẩn cấp?{' '}
              <a
                href="#crisis"
                className="font-semibold text-red-700 underline underline-offset-2 hover:text-red-800"
              >
                Xem đường dây nóng
              </a>
            </p>
          </div>

          <div className="ed-fade relative pb-8 lg:col-span-6" style={{ animationDelay: '120ms' }}>
            <SmartImage
              name="atmosphere-cozy"
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
              className="rounded-[2rem] shadow-xl ring-1 ring-slate-900/5"
            />
            {/* Translucent material floating over the photo. */}
            <div className="cbt-material absolute inset-x-4 bottom-0 rounded-2xl p-4 sm:inset-x-auto sm:right-6 sm:max-w-xs">
              <p className="text-sm font-semibold text-slate-900">Luôn có người đồng hành</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">
                Trợ lý CBT trả lời bất kỳ lúc nào và chuyển bạn tới tham vấn viên khi cần.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Each section below renders its own heading; the page adds none. */}
      <StatsRow />
      <HowItWorks />
      <ServicesGrid />
      <MidCta />
      <CoursesTabs />
      <TeamGrid />
      <TestimonialsCarousel />
      <VideoPlayer />

      <section className="bg-slate-50 py-20 lg:py-28" aria-label="Câu hỏi thường gặp">
        <FaqAccordion />
      </section>

      {/* Anchor target for the hero's "Xem đường dây nóng" link. */}
      <div id="crisis" className="scroll-mt-20">
        <CrisisBanner />
      </div>

      {/* Closing: one decision, plus direct contact for anyone who prefers a person. */}
      <section
        className="bg-slate-900 py-20 text-white lg:py-24"
        aria-labelledby="home-final-title"
      >
        <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-7">
            <h2
              id="home-final-title"
              className="text-balance text-4xl font-bold leading-[1.06] tracking-[-0.03em] sm:text-5xl"
            >
              Sẵn sàng bắt đầu?
            </h2>
            <p className="mt-4 max-w-md text-lg leading-relaxed text-slate-300">
              Tạo tài khoản, làm bài PHQ-9 và nhận gợi ý tham vấn viên phù hợp. Mất khoảng 5 phút.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/register" className={PRIMARY_CTA_ON_DARK}>
                Tạo tài khoản
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                  strokeWidth={2.5}
                  aria-hidden="true"
                />
              </Link>
              <Link to="/contact" className={SECONDARY_CTA_ON_DARK}>
                Nói chuyện với tư vấn
              </Link>
            </div>
          </div>

          <div className="ed-fade lg:col-span-5" style={{ animationDelay: '120ms' }}>
            <h3 className="text-sm font-semibold text-slate-300">Liên hệ trực tiếp</h3>
            <ul className="mt-4 space-y-5 text-base">
              <li className="flex items-start gap-3">
                <Phone className="mt-1 h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <div className="text-sm text-slate-300">Hotline 24/7</div>
                  <a
                    href="tel:19006868"
                    className="text-xl font-semibold tabular-nums text-white transition-colors hover:text-brand-200"
                  >
                    1900 6868
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <Mail className="mt-1 h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <div className="text-sm text-slate-300">Email</div>
                  <a
                    href="mailto:hello@mind.vn"
                    className="font-medium text-white transition-colors hover:text-brand-200"
                  >
                    hello@mind.vn
                  </a>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-1 h-4 w-4 text-slate-400" aria-hidden="true" />
                <div>
                  <div className="text-sm text-slate-300">Văn phòng</div>
                  <div className="text-slate-100">Tầng 5, Hapro Building, 11B Cát Linh, Hà Nội</div>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  )
}
