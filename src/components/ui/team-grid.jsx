import { ArrowRight, Briefcase, Award, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file TeamGrid — counselor cards (compact).
 *
 * Counselor avatars are masked for non-staff (the API returns `avatar=null`),
 * so cards are text-led: name, title, two specialties, one line of credentials,
 * price. Redesign: flat card (hairline ring instead of border + shadow + hover
 * shadow-xl), numerals set tabular, the price is the only brand-coloured
 * figure, and the card CTA is a plain link so the section has a single pill
 * button ("Xem tất cả") instead of seven.
 */
export function TeamGrid() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 6)

  return (
    <section className="bg-white py-20 lg:py-28" aria-label="Đội ngũ tham vấn viên">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Đội ngũ chuyên gia"
          title={'Gặp gỡ <em>tham vấn viên</em> của chúng tôi'}
          description="Tham vấn viên có bằng cấp Thạc sĩ trở lên, chứng chỉ hành nghề và chứng nhận về CBT."
          align="center"
        />

        {isLoading ? (
          <p className="text-center text-slate-600" role="status">
            Đang tải danh sách tham vấn viên…
          </p>
        ) : (
          <ul className="cbt-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {counselors.map((c) => (
              <li key={c.id} className="flex">
                <Link
                  to={`/counselors/${c.id}`}
                  className="group flex w-full flex-col rounded-3xl bg-slate-50 p-6 ring-1 ring-slate-900/5 transition-[transform,box-shadow,background-color] duration-150 hover:bg-white hover:shadow-lg active:scale-[0.985]"
                >
                  <h3 className="text-lg font-semibold leading-snug text-slate-900">
                    {c.fullName}
                  </h3>
                  <p className="mt-0.5 text-sm text-slate-600">{c.title}</p>

                  {c.specialty?.length > 0 && (
                    <p className="mt-3 text-sm font-medium text-brand-700">
                      {c.specialty.slice(0, 2).join(' · ')}
                    </p>
                  )}

                  <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                    <span className="flex items-center gap-1">
                      <Star
                        className="h-3.5 w-3.5 fill-amber-400 text-amber-500"
                        aria-hidden="true"
                      />
                      <span className="sr-only">Đánh giá </span>
                      <span className="font-semibold tabular-nums text-slate-800">{c.rating}</span>
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">{c.experience}</span> năm
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="tabular-nums">{c.totalSessions}+</span> phiên
                    </span>
                  </p>

                  <div className="mt-auto flex items-end justify-between gap-3 border-t border-slate-200 pt-4">
                    <div className="mt-4">
                      <p className="text-xs text-slate-600">Từ</p>
                      <p className="text-2xl font-bold tabular-nums tracking-[-0.02em] text-brand-700">
                        {formatVND(c.pricePerSession)}
                        <span className="ml-1 text-xs font-medium tracking-normal text-slate-600">
                          / buổi 50 phút
                        </span>
                      </p>
                    </div>
                    <span className="mb-1 inline-flex items-center gap-1 text-sm font-semibold text-brand-700 transition-[gap] duration-150 group-hover:gap-2">
                      Xem hồ sơ
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-10 text-center">
          <Link
            to="/counselors"
            className="inline-flex min-h-12 items-center gap-2 rounded-full bg-brand-600 px-6 text-base font-semibold text-white shadow-glow-brand transition-[transform,background-color] duration-150 hover:bg-brand-700 active:scale-[0.97]"
          >
            Xem tất cả tham vấn viên
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
