import { ArrowRight, Award, CheckCircle2, Clock, DollarSign, Users } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCourses } from '@/features/home/data/useHomeData'

/**
 * @file CoursesTabs — Tab navigation + content swap (React state).
 * Editorial redesign: bỏ gradient bg-eduwell + shadow-glow-brand + cbt-btn-pill.
 * Tab active: solid bg-slate-900. Card: border thay vì shadow đậm.
 */
export function CoursesTabs() {
  const { data: courses = [] } = useCourses()
  const [activeId, setActiveId] = useState(courses[0]?.id || null)
  const active = courses.find((c) => c.id === activeId) || courses[0]

  if (!active) return null

  return (
    <section
      className="relative overflow-hidden bg-amber-50/20 py-20 lg:py-24"
      aria-label="Chương trình trị liệu"
    >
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
            className="ed-scroll-sm flex gap-2 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:thin] lg:col-span-4 lg:max-h-[min(70vh,640px)] lg:flex-col lg:overflow-y-auto lg:overscroll-contain lg:pb-0 lg:pr-2"
            role="tablist"
          >
            {courses.map((c) => {
              const selected = active.id === c.id
              return (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(c.id)}
                  className={`group flex flex-shrink-0 items-center gap-3 rounded-md border p-4 text-left transition-colors lg:w-full ${
                    selected
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-900 hover:border-slate-400'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-md ${
                      selected
                        ? 'bg-white/15 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Award className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold">{c.title}</div>
                    <div
                      className={`mt-0.5 truncate text-xs ${
                        selected ? 'text-white/70' : 'text-slate-500'
                      }`}
                    >
                      {c.subtitle}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Tab content */}
          <div className="lg:col-span-8">
            <Card
              key={active.id}
              className="overflow-hidden border border-slate-200 bg-white animate-fade-in-up shadow-none"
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
                  <div className="absolute right-4 top-4 rounded-md border border-slate-200 bg-white px-3 py-2">
                    <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                      Giá ưu đãi
                    </div>
                    <div className="text-lg font-bold text-slate-900">
                      {active.priceLabel}
                    </div>
                    {active.originalPrice && (
                      <div className="text-[10px] text-slate-400 line-through">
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

                    <h3
                      className="text-2xl font-semibold leading-tight text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {active.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-slate-600">
                      {active.description}
                    </p>

                    {/* Outcomes */}
                    <ul className="space-y-2">
                      {active.outcomes.map((o) => (
                        <li
                          key={o}
                          className="flex items-start gap-2 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-brand-600" />
                          {o}
                        </li>
                      ))}
                    </ul>

                    {/* Meta row */}
                    <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-center">
                      <div>
                        <Clock className="mx-auto h-4 w-4 text-slate-500" />
                        <div className="mt-1 text-xs text-slate-500">
                          {active.duration}
                        </div>
                      </div>
                      <div>
                        <Users className="mx-auto h-4 w-4 text-slate-500" />
                        <div className="mt-1 text-xs text-slate-500">
                          {active.sessions} buổi
                        </div>
                      </div>
                      <div>
                        <DollarSign className="mx-auto h-4 w-4 text-slate-500" />
                        <div className="mt-1 text-xs text-slate-500">
                          {formatVND(Math.round(active.price / active.sessions))}/buổi
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <Link
                        to="/register"
                        style={{ color: '#ffffff' }}
                        className="inline-flex h-11 items-center gap-2 rounded-md bg-slate-900 px-5 text-[14px] font-bold transition hover:bg-brand-700"
                      >
                        Đăng ký chương trình
                        <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
                      </Link>
                      <Link
                        to="/counselors"
                        className="inline-flex h-11 items-center gap-1 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900"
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
