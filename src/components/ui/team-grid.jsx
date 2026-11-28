import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { CounselorCard } from '@/components/ui/counselor-card'
import { SectionHeading } from '@/components/ui/section-heading'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file TeamGrid — counselor cards (compact).
 *
 * Counselor avatars are masked for non-staff (the API returns `avatar=null`),
 * so cards are text-led (see `CounselorCard`). The section has a single pill
 * button ("Xem tất cả") instead of seven.
 */
export function TeamGrid({ nicknameOnly = false }) {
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
                <CounselorCard counselor={c} nicknameOnly={nicknameOnly} />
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
