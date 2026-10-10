import { Star } from 'lucide-react'

import { Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useTestimonials } from '@/features/home/data/useHomeData'

/**
 * @file TestimonialsCarousel — Grid 4-up (responsive) với avatar + quote + rating.
 * Pattern từ 573 testimonials section với 8 items.
 */
export function TestimonialsCarousel() {
  const { data: testimonials = [] } = useTestimonials()

  return (
    <section
      className="relative overflow-hidden bg-rose-50/60 py-20"
      aria-label="Cảm nhận từ thân chủ"
    >
      <DecorativeBlob color="secondary" size="lg" position="top-right" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cảm nhận thực tế"
          title={'Thân chủ <em>nói gì</em> về chúng tôi'}
          description="Hơn 2,500 phiên trị liệu đã được thực hiện. Đây là một vài chia sẻ từ những thân chủ đã đồng hành cùng MIND."
          align="center"
          withDivider
        />

        <div className="cbt-stagger mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((t) => (
            <Card
              key={t.id}
              className="group relative h-full hover:-translate-y-1 hover:shadow-xl"
            >
              <CardContent className="space-y-4 p-6">
                {/* Quote icon decoration */}
                <img
                  src="/assets/573-eduwell/images/quote.png"
                  alt=""
                  aria-hidden="true"
                  className="absolute right-4 top-4 h-6 w-6 opacity-20"
                />

                {/* Stars */}
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>

                {/* Text */}
                <p className="text-sm italic leading-relaxed text-[var(--color-text)]">
                  "{t.content}"
                </p>

                {/* Author */}
                <div className="flex items-center gap-3 border-t border-[var(--color-border)] pt-3">
                  <div className="cbt-avatar-ring h-10 w-10 flex-shrink-0">
                    <img
                      src={toCdnUrl(t.avatar, { w: 80, h: 80, crop: 'fill', gravity: 'face' })}
                      alt={t.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{t.name}</div>
                    <div className="truncate text-xs text-[var(--color-muted)]">
                      {t.role}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
