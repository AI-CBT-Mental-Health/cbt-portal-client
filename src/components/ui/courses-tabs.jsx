import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Award, CheckCircle2, Clock, DollarSign, Users } from 'lucide-react'

import { Badge, Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCourses } from '@/features/home/data/useHomeData'

/**
 * @file CoursesTabs — Tab navigation + content swap (React state).
 * Pattern từ 573 "Our Courses" nacc + 4 tabs.
 */
export function CoursesTabs() {
  const { data: courses = [] } = useCourses()
  const [activeId, setActiveId] = useState(courses[0]?.id || null)
  const active = courses.find((c) => c.id === activeId) || courses[0]

  if (!active) return null

  return (
    <section
      className="relative overflow-hidden bg-amber-50/70 py-20"
      aria-label="Chương trình trị liệu"
    >
      <DecorativeBlob color="secondary" size="lg" position="top-right" opacity={0.08} />
      <DecorativeBlob color="primary" size="md" position="bottom-left" opacity={0.08} />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Chương trình trị liệu"
          title={'Các lộ trình <em>cá nhân hoá</em> theo nhu cầu'}
          description="Mỗi chương trình được thiết kế bởi chuyên gia, có thời lượng cụ thể và mục tiêu rõ ràng — được hỗ trợ tài chính qua gói trả góp 0%."
          align="center"
          withDivider
        />

        {/* Tab sidebar (desktop) / pill bar (mobile) */}
        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <div
            className="cbt-stagger flex gap-2 overflow-x-auto lg:col-span-4 lg:flex-col lg:gap-3"
            role="tablist"
          >
            {courses.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active.id === c.id}
                onClick={() => setActiveId(c.id)}
                className={`group flex-shrink-0 rounded-xl border p-4 text-left transition-all duration-300 lg:w-full ${
                  active.id === c.id
                    ? 'border-brand-300 bg-eduwell text-white shadow-glow-brand'
                    : 'border-[var(--color-border)] bg-white text-[var(--color-text)] hover:border-brand-300 hover:bg-brand-50/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg ${
                      active.id === c.id
                        ? 'bg-white/20 text-white'
                        : 'bg-brand-50 text-brand-700'
                    }`}
                  >
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">{c.title}</div>
                    <div
                      className={`mt-0.5 text-xs ${
                        active.id === c.id ? 'text-white/80' : 'text-[var(--color-muted)]'
                      }`}
                    >
                      {c.subtitle}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Tab content */}
          <div className="lg:col-span-8">
            <Card
              key={active.id}
              className="overflow-hidden border-[var(--color-border)] animate-fade-in-up"
            >
              <div className="grid md:grid-cols-5">
                <div className="relative md:col-span-2">
                  <img
                    src={toCdnUrl(active.image, { w: 600, h: 500, crop: 'fill' })}
                    alt={active.title}
                    loading="lazy"
                    className="h-64 w-full object-cover md:h-full"
                  />
                  {/* Price badge */}
                  <div className="absolute right-4 top-4 rounded-xl bg-white/95 px-3 py-2 shadow-md backdrop-blur">
                    <div className="text-xs text-[var(--color-muted)]">Giá ưu đãi</div>
                    <div className="text-lg font-extrabold text-brand-700">
                      {active.priceLabel}
                    </div>
                    {active.originalPrice && (
                      <div className="text-[10px] text-[var(--color-muted)] line-through">
                        {active.originalPrice}
                      </div>
                    )}
                  </div>
                </div>

                <div className="md:col-span-3">
                  <CardContent className="space-y-5 p-6 md:p-8">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand">{active.category}</Badge>
                      <Badge variant="info">{active.level}</Badge>
                    </div>

                    <h3 className="text-2xl font-extrabold">{active.title}</h3>

                    <p className="text-sm leading-relaxed text-[var(--color-muted)]">
                      {active.description}
                    </p>

                    {/* Outcomes */}
                    <ul className="space-y-2">
                      {active.outcomes.map((o) => (
                        <li
                          key={o}
                          className="flex items-start gap-2 text-sm text-[var(--color-text)]"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600" />
                          {o}
                        </li>
                      ))}
                    </ul>

                    {/* Meta row */}
                    <div className="grid grid-cols-3 gap-3 border-t border-[var(--color-border)] pt-4 text-center">
                      <div>
                        <Clock className="mx-auto h-4 w-4 text-brand-600" />
                        <div className="mt-1 text-xs text-[var(--color-muted)]">
                          {active.duration}
                        </div>
                      </div>
                      <div>
                        <Users className="mx-auto h-4 w-4 text-brand-600" />
                        <div className="mt-1 text-xs text-[var(--color-muted)]">
                          {active.sessions} buổi
                        </div>
                      </div>
                      <div>
                        <DollarSign className="mx-auto h-4 w-4 text-brand-600" />
                        <div className="mt-1 text-xs text-[var(--color-muted)]">
                          {formatVND(Math.round(active.price / active.sessions))}/buổi
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link to="/register" className="cbt-btn-pill text-sm">
                        Đăng ký chương trình
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        to="/counselors"
                        className="cbt-btn-outline-pill text-sm"
                      >
                        Tư vấn miễn phí
                      </Link>
                    </div>
                  </CardContent>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </section>
  )
}
