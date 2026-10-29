import { Star } from 'lucide-react'

import { SectionHeading } from '@/components/ui'
import { avatarColor, avatarInitials } from '@/core/format'
import { useTestimonials } from '@/features/home/data/useHomeData'

/**
 * @file TestimonialsCarousel — responsive grid of client quotes.
 *
 * Renders nothing when there are no testimonials (an empty "social proof"
 * section reads as a bug). Redesign: individual quote cards with generous
 * padding replace the 1px-gap grid trick; the rating is exposed to assistive
 * tech as text rather than a run of anonymous star icons; the "2,500 phiên"
 * claim was removed because it had no source.
 */
export function TestimonialsCarousel() {
  const { data: testimonials = [] } = useTestimonials()

  if (!testimonials.length) return null

  return (
    <section className="bg-white py-20 lg:py-28" aria-label="Cảm nhận từ thân chủ">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Cảm nhận"
          title={'Thân chủ <em>nói gì</em> về MIND'}
          description="Chia sẻ từ những người đã đồng hành cùng MIND trong hành trình chăm sóc sức khỏe tinh thần."
          align="center"
        />

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((t) => (
            <li key={t.id} className="flex">
              <figure className="flex w-full flex-col rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-900/5">
                <div className="flex items-center gap-0.5" role="img" aria-label={`${t.rating} trên 5 sao`}>
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star
                      key={i}
                      className="h-4 w-4 fill-amber-400 text-amber-500"
                      aria-hidden="true"
                    />
                  ))}
                </div>

                <blockquote className="mt-4 flex-1 text-base leading-relaxed text-slate-800">
                  “{t.content}”
                </blockquote>

                <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-200 pt-4">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white"
                    style={{ backgroundColor: avatarColor(t.name) }}
                    aria-hidden="true"
                  >
                    {avatarInitials(t.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">
                      {t.name}
                    </span>
                    <span className="block truncate text-xs text-slate-600">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
