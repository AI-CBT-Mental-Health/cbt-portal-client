import { Link } from 'react-router-dom'
import { ArrowRight, Heart, Phone } from 'lucide-react'

import {
  CoursesTabs,
  CrisisBanner,
  DecorativeBlob,
  FaqAccordion,
  HeroBanner,
  HowItWorks,
  MidCta,
  NewsletterForm,
  RichFooter,
  ServicesGrid,
  StatsRow,
  TeamGrid,
  TestimonialsCarousel,
  TrustBadges,
  VideoPlayer,
} from '@/components/ui'

/**
 * @file HomePage — Marketing landing premium với 15 sections.
 * Sections:
 *  1. HeroBanner (50/50 + image + glass cards)
 *  2. TrustBadges (partner logos strip)
 *  3. StatsRow (5 số liệu có nguồn)
 *  4. HowItWorks (4 bước step)
 *  5. ServicesGrid (4 dịch vụ với PNG icons + 4 bullets/card)
 *  6. CoursesTabs (4 chương trình tab)
 *  7. MidCta (image + text + CTA)
 *  8. TeamGrid (6 counselors với avatar)
 *  9. TestimonialsCarousel (8 testimonials)
 * 10. VideoPlayer (video intro)
 * 11. FaqAccordion (10 FAQ với filter)
 * 12. CrisisBanner (red emergency)
 * 13. NewsletterForm (email signup)
 * 14. FinalCta (gradient)
 * 15. RichFooter (3-col + social + trust badges)
 */
export function HomePage() {
  return (
    <>
      <HeroBanner />

      <TrustBadges />

      <StatsRow />

      <HowItWorks />

      <ServicesGrid />

      <CoursesTabs />

      <MidCta />

      <TeamGrid />

      <TestimonialsCarousel />

      <VideoPlayer />

      <FaqAccordion />

      <CrisisBanner />

      <NewsletterForm />

      {/* Final CTA gradient — kept from original */}
      <section className="relative overflow-hidden py-24">
        <div className="absolute inset-0 bg-eduwell opacity-95" />
        <DecorativeBlob color="secondary" size="xl" position="top-left" opacity={0.2} />
        <DecorativeBlob color="primary" size="xl" position="bottom-right" opacity={0.2} />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
          <Heart className="mx-auto mb-6 h-12 w-12 text-white" fill="currentColor" />
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Sẵn sàng bắt đầu hành trình chữa lành?
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-white/90">
            Đăng ký miễn phí, làm bài đánh giá PHQ-9 và nhận gợi ý tham vấn viên phù hợp
            trong vòng 5 phút.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-full bg-white px-8 py-3 font-semibold text-brand-700 shadow-xl transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl"
            >
              Tạo tài khoản miễn phí
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="cbt-btn-outline-pill border-white/60 text-white hover:bg-white/10 hover:border-white"
            >
              <Phone className="h-4 w-4" />
              Liên hệ tư vấn
            </Link>
          </div>
        </div>
      </section>

      <RichFooter />
    </>
  )
}
