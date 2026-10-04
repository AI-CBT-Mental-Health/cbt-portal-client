import { Link } from 'react-router-dom'
import { ArrowRight, Award, Briefcase, Star } from 'lucide-react'

import { Badge, Card, CardContent, DecorativeBlob, SectionHeading } from '@/components/ui'
import { formatVND } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file TeamGrid — 6 counselors grid với avatar ring + stats + CTA.
 * Pattern từ 573 "Team" section với 5 team-member + 569 counselor cards.
 */
export function TeamGrid() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 6)

  return (
    <section
      className="relative overflow-hidden bg-white py-20"
      aria-label="Đội ngũ tham vấn viên"
    >
      <DecorativeBlob color="primary" size="lg" position="top-left" opacity={0.06} />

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
                className="group overflow-hidden border-[var(--color-border)] hover:border-brand-300"
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-brand-50 to-secondary-50">
                  <img
                    src={c.avatar}
                    alt={c.fullName}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Specialty overlay */}
                  <div className="absolute left-3 top-3 flex flex-col gap-1">
                    {c.specialty.slice(0, 2).map((s) => (
                      <Badge
                        key={s}
                        variant="brand"
                        className="bg-white/90 text-brand-700 shadow-sm backdrop-blur"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <CardContent className="space-y-3 p-5 text-center">
                  <h3 className="cbt-gradient-text text-lg font-bold">{c.fullName}</h3>
                  <p className="text-sm text-[var(--color-muted)]">{c.title}</p>

                  <div className="flex items-center justify-center gap-3 text-xs text-[var(--color-muted)]">
                    <span className="flex items-center gap-1">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <strong className="text-[var(--color-text)]">{c.rating}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Briefcase className="h-3 w-3" />
                      {c.experience} năm
                    </span>
                    <span className="flex items-center gap-1">
                      <Award className="h-3 w-3" />
                      {c.totalSessions}+ phiên
                    </span>
                  </div>

                  <div className="border-t border-[var(--color-border)] pt-3">
                    <div className="text-xs text-[var(--color-muted)]">Từ</div>
                    <div className="cbt-stat-card-value text-2xl">
                      {formatVND(c.pricePerSession)}
                    </div>
                    <div className="text-[10px] text-[var(--color-muted)]">/ buổi 50 phút</div>
                  </div>

                  <Link
                    to={`/counselors/${c.id}`}
                    className="cbt-btn-outline-pill mt-2 w-full text-sm"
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
