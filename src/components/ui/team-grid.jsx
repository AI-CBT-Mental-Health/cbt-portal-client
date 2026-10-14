import { Link } from 'react-router-dom'
import { ArrowRight, Award, Briefcase, Star } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file TeamGrid — counselor cards (compact).
 *
 * Phase 11 redesign: đã bỏ div `aspect-[4/5]` chứa ảnh/initials vì counselor
 * avatar bị mask cho non-staff (BE trả `avatar=null`). Card gọn lại, badge
 * specialty dồn xuống CardContent cùng tên + giá.
 */
export function TeamGrid() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 6)

  return (
    <section
      className="relative overflow-hidden bg-white py-20 lg:py-24"
      aria-label="Đội ngũ tham vấn viên"
    >
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Đội ngũ chuyên gia"
          title={'Gặp gỡ <em>tham vấn viên</em> của chúng tôi'}
          description="100% tham vấn viên có bằng cấp Thạc sĩ trở lên, chứng chỉ hành nghề và chứng nhận quốc tế về CBT."
          align="center"
          withDivider
        />

        {isLoading ? (
          <div className="mt-12 text-center text-[var(--color-muted)]">Đang tải...</div>
        ) : (
          <div className="cbt-stagger mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {counselors.map((c) => (
              <Card
                key={c.id}
                interactive
                className="group flex h-full flex-col overflow-hidden border-slate-200 bg-white shadow-sm hover:border-teal-300 hover:shadow-xl"
              >
                <CardContent className="flex flex-1 flex-col p-5 text-center">
                  <h3 className="text-lg font-bold tracking-tight text-slate-900">{c.fullName}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{c.title}</p>

                  {/* Specialty tags — moved up (Phase 11) vì đã bỏ ảnh. */}
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5">
                    {c.specialty.slice(0, 2).map((s) => (
                      <Badge
                        key={s}
                        className="border-0 bg-slate-100 text-slate-700 shadow-sm"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                      <strong className="font-semibold text-slate-800">{c.rating}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.experience} năm
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="h-3.5 w-3.5" aria-hidden="true" />
                      {c.totalSessions}+ phiên
                    </span>
                  </div>

                  <div className="mt-4 flex-1 border-t border-slate-100 pt-3">
                    <div className="text-xs text-slate-500">Từ</div>
                    <div className="text-2xl font-extrabold tracking-tight text-teal-700">
                      {formatVND(c.pricePerSession)}
                    </div>
                    <div className="text-[10px] text-slate-500">/ buổi 50 phút</div>
                  </div>

                  <Link
                    to={`/counselors/${c.id}`}
                    className="cbt-btn-outline-pill mt-4 w-full text-sm"
                  >
                    Xem chi tiết
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <div className="mt-10 text-center">
          <Link to="/counselors" className="cbt-btn-pill text-sm">
            Xem tất cả tham vấn viên
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  )
}
