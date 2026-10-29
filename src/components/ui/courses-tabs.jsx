import { ArrowRight, CheckCircle2, Clock, Users, Wallet } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCourses } from '@/features/home/data/useHomeData'

/**
 * @file CoursesTabs — course selector (left) + selected course detail (right).
 *
 * Redesign: the selector is a proper tablist with a roving selected state
 * (`aria-selected` + `aria-controls`), a solid brand highlight instead of a
 * near-black slab, and no per-tab icon (the same Award icon on every tab told
 * the user nothing). The detail panel is a single flat surface; the price sits
 * in the facts row rather than as a badge floating over the photo.
 * Removed the unsourced "trả góp 0%" claim from the section lead.
 */
export function CoursesTabs() {
  const { data: courses = [] } = useCourses()
  const [activeId, setActiveId] = useState(null)
  const active = courses.find((c) => c.id === activeId) || courses[0]

  if (!active) return null

  const perSession = formatVND(Math.round(active.price / active.sessions))

  return (
    <section className="bg-slate-50 py-20 lg:py-28" aria-label="Chương trình trị liệu">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Chương trình trị liệu"
          title={'Lộ trình <em>cá nhân hóa</em> theo nhu cầu'}
          description="Mỗi chương trình do chuyên gia thiết kế, có thời lượng cụ thể và mục tiêu rõ ràng."
          align="center"
        />

        <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
          <div
            className="ed-scroll-sm -mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 pb-2 [scrollbar-width:thin] sm:mx-0 sm:px-0 lg:col-span-4 lg:max-h-[min(70vh,640px)] lg:flex-col lg:overflow-y-auto lg:overscroll-contain lg:pb-0 lg:pr-1"
            role="tablist"
            aria-label="Danh sách chương trình"
            aria-orientation="vertical"
          >
            {courses.map((c) => {
              const selected = active.id === c.id
              return (
                <button
                  key={c.id}
                  id={`course-tab-${c.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls="course-panel"
                  onClick={() => setActiveId(c.id)}
                  className={`min-h-14 shrink-0 rounded-2xl px-4 py-3 text-left transition-[transform,background-color,color,box-shadow] duration-150 active:scale-[0.97] lg:w-full ${
                    selected
                      ? 'bg-brand-600 text-white shadow-glow-brand'
                      : 'bg-white text-slate-900 ring-1 ring-slate-900/5 hover:bg-brand-50'
                  }`}
                >
                  <span className="block text-sm font-semibold leading-snug">{c.title}</span>
                  <span
                    className={`mt-0.5 block truncate text-xs ${
                      selected ? 'text-white/85' : 'text-slate-600'
                    }`}
                  >
                    {c.subtitle}
                  </span>
                </button>
              )
            })}
          </div>

          <div
            id="course-panel"
            role="tabpanel"
            aria-labelledby={`course-tab-${active.id}`}
            className="lg:col-span-8"
          >
            <article
              key={active.id}
              className="ed-fade grid overflow-hidden rounded-3xl bg-white ring-1 ring-slate-900/5 md:grid-cols-5"
            >
              <img
                src={toCdnUrl(active.image, { w: 600, h: 500, crop: 'fill' })}
                alt={active.title}
                loading="lazy"
                className="h-56 w-full object-cover md:col-span-2 md:h-full"
              />

              <div className="space-y-5 p-6 md:col-span-3 md:p-8">
                <p className="text-sm font-semibold text-brand-700">
                  {[active.category, active.level].filter(Boolean).join(' · ')}
                </p>

                <h3 className="text-balance text-2xl font-semibold leading-tight tracking-[-0.02em] text-slate-900">
                  {active.title}
                </h3>

                <p className="text-base leading-relaxed text-slate-600">{active.description}</p>

                <ul className="space-y-2">
                  {active.outcomes.map((o) => (
                    <li key={o} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-brand-600"
                        aria-hidden="true"
                      />
                      {o}
                    </li>
                  ))}
                </ul>

                <dl className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-4">
                  <div>
                    <dt className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      Thời lượng
                    </dt>
                    <dd className="mt-1 text-sm font-semibold text-slate-900">{active.duration}</dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      Số buổi
                    </dt>
                    <dd className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                      {active.sessions} buổi
                    </dd>
                  </div>
                  <div>
                    <dt className="flex items-center gap-1.5 text-xs text-slate-600">
                      <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                      Chi phí
                    </dt>
                    <dd className="mt-1 text-sm font-semibold tabular-nums text-slate-900">
                      {active.priceLabel}
                    </dd>
                    <dd className="text-xs tabular-nums text-slate-600">{perSession} / buổi</dd>
                  </div>
                </dl>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link
                    to="/register"
                    className="group inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-base font-semibold text-white shadow-glow-brand transition-[transform,background-color,box-shadow] duration-150 hover:bg-brand-700 active:scale-[0.97]"
                  >
                    Đăng ký chương trình
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
                      strokeWidth={2.5}
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    to="/counselors"
                    className="inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-brand-700 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]"
                  >
                    Tư vấn miễn phí
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  )
}
