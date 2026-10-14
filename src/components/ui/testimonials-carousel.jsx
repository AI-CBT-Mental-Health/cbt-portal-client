import { Star } from 'lucide-react'

import { CardContent, SectionHeading } from '@/components/ui'
import { avatarColor, avatarInitials } from '@/core/format'
import { useTestimonials } from '@/features/home/data/useHomeData'

/**
 * @file TestimonialsCarousel — Grid 4-up, editorial style.
 * Redesign: bỏ quote.png decoration, bỏ hover-translate + shadow-xl.
 * Card = border-b + spacing, tone amber-50/20.
 */
export function TestimonialsCarousel() {
  const { data: testimonials = [] } = useTestimonials()

  return (
    <section
      className="relative overflow-hidden bg-rose-50/20 py-20 lg:py-24"
      aria-label="Cảm nhận từ thân chủ"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cảm nhận thực tế"
          title={'Thân chủ <em>nói gì</em> về chúng tôi'}
          description="Hơn 2,500 phiên trị liệu đã được thực hiện. Đây là một vài chia sẻ từ những thân chủ đã đồng hành cùng MIND."
          align="center"
          withDivider
        />

        <div className="mt-12 grid gap-px bg-slate-200 sm:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((t) => (
            <div
              key={t.id}
              className="flex h-full flex-col bg-white p-6"
            >
              <CardContent className="flex h-full flex-col space-y-4 p-0">
                {/* Stars */}
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                    />
                  ))}
                </div>

                {/* Text */}
                <p className="flex-1 text-sm leading-relaxed text-slate-700">
                  "{t.content}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3 border-t border-slate-200 pt-3">
                  <div
                    className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-[12px] font-semibold text-white"
                    style={{ backgroundColor: avatarColor(t.name) }}
                    aria-hidden="true"
                  >
                    {avatarInitials(t.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {t.name}
                    </div>
                    <div className="truncate text-xs text-slate-500">
                      {t.role}
                    </div>
                  </div>
                </div>
              </CardContent>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
