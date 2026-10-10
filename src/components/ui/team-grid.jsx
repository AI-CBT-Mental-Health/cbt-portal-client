import { Link } from 'react-router-dom'
import { ArrowRight, Award, Briefcase, Star } from 'lucide-react'

import { Badge, Card, CardContent, SectionHeading } from '@/components/ui'
import { avatarColor, avatarInitials, formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file TeamGrid — counselor cards with a real portrait, rating and session count.
 *
 * Redesign note: portraits sat in a 192px `bg-gradient-to-br from-brand-50`
 * box, the name used `cbt-gradient-text` (rainbow gradient per card), and a
 * `DecorativeBlob` floated behind the whole section. Photos are now 4:5 so a
 * face is not cropped, names use solid slate-900, and the decorative blob is
 * gone — a therapist roster should look like a roster, not a showcase.
 */
export function TeamGrid() {
  const { data, isLoading } = useCounselors()
  const counselors = (data?.counselors || []).slice(0, 6)

  return (
    <section
      className="relative overflow-hidden bg-white py-20"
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
                {/* 4:5 portrait — faces are not cropped at the top. Khi avatar
                    da bi mask (non-staff), the hien block initials de tranh
                    cho client/anonymous load asset that qua CDN. */}
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-slate-100">
                  {c.avatar ? (
                    <img
                      src={toCdnUrl(c.avatar, { w: 400, h: 500, crop: 'fill', gravity: 'face' })}
                      alt={`${c.fullName} — ${c.title}`}
                      loading="lazy"
                      decoding="async"
                      width="400"
                      height="500"
                      className="h-full w-full object-cover object-top transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div
                      className="flex h-full w-full items-center justify-center text-5xl font-extrabold text-white"
                      style={{ backgroundColor: avatarColor(c.fullName) }}
                      aria-label={c.fullName}
                    >
                      {avatarInitials(c.fullName)}
                    </div>
                  )}
                  {/* Bottom scrim so the specialty badges stay legible. */}
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-900/70 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                    {c.specialty.slice(0, 2).map((s) => (
                      <Badge
                        key={s}
                        className="border-0 bg-white/95 text-slate-700 shadow-sm backdrop-blur"
                      >
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <CardContent className="flex flex-1 flex-col p-5 text-center">
                  <h3 className="text-lg font-bold tracking-tight text-slate-900">{c.fullName}</h3>
                  <p className="mt-0.5 text-sm text-slate-600">{c.title}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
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
