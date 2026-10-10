import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Award, Briefcase, Shield, Star } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  DecorativeBlob,
} from '@/components/ui'
import { avatarColor, avatarInitials, formatVND } from '@/core/format'
import { toCdnUrl } from '@/core/uploads/cloudinary'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file CounselorsPage — Danh sách tham vấn viên với filter specialty.
 */
export function CounselorsPage() {
  const { data, isLoading } = useCounselors()
  const counselors = data?.counselors || []

  const categories = useMemo(() => {
    const set = new Set()
    counselors.forEach((c) => c.specialty.forEach((s) => set.add(s)))
    return ['all', ...Array.from(set)]
  }, [counselors])

  const [filter, setFilter] = useState('all')
  const filtered =
    filter === 'all'
      ? counselors
      : counselors.filter((c) =>
          c.specialty.some((s) => s.toLowerCase().includes(filter.toLowerCase())),
        )

  return (
    <>
      {/* Hero */}
      <section className="cbt-hero">
        <DecorativeBlob color="primary" size="lg" position="top-right" opacity={0.18} />
        <DecorativeBlob color="secondary" size="md" position="bottom-left" opacity={0.15} />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="brand" className="mb-3">
            Tham vấn viên
          </Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Đội ngũ <span className="text-eduwell">tham vấn viên</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-[var(--color-muted)]">
            Được đào tạo chuyên sâu về CBT, có chứng chỉ hành nghề và nhiều năm kinh nghiệm.
            Tất cả đều qua đánh giá population suitability và clinical expertise.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Filter */}
          <div className="mb-10 flex flex-wrap items-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                className={`cbt-filter-pill ${filter === c ? 'active' : ''}`}
              >
                {c === 'all' ? 'Tất cả' : c}
              </button>
            ))}
          </div>

          {isLoading ? (
            <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-[var(--color-muted)]">
              Không tìm thấy tham vấn viên phù hợp với bộ lọc này.
            </p>
          ) : (
            <div className="cbt-stagger grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <Card
                  key={c.id}
                  interactive
                  className="overflow-hidden border-[var(--color-border)] hover:border-brand-300"
                >
                  <div className="cbt-avatar-ring mx-auto mt-5 h-28 w-28">
                    {c.avatar ? (
                      <img
                        src={toCdnUrl(c.avatar, { w: 200, h: 200, crop: 'fill', gravity: 'face' })}
                        alt={c.fullName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div
                        className="flex h-full w-full items-center justify-center text-2xl font-bold text-white"
                        style={{ backgroundColor: avatarColor(c.fullName) }}
                        aria-label={c.fullName}
                      >
                        {avatarInitials(c.fullName)}
                      </div>
                    )}
                  </div>
                  <CardContent className="space-y-3 p-5 text-center">
                    <h3 className="cbt-gradient-text text-lg font-bold">{c.fullName}</h3>
                    <p className="text-sm text-[var(--color-muted)]">{c.title}</p>
                    <div className="flex items-center justify-center gap-3 text-xs text-[var(--color-muted)]">
                      <span className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        {c.rating}
                      </span>
                      <span className="flex items-center gap-1">
                        <Briefcase className="h-3 w-3" />
                        {c.experience} năm
                      </span>
                      <span className="flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        {c.totalSessions} phiên
                      </span>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1">
                      {c.specialty.slice(0, 3).map((s) => (
                        <Badge key={s} variant="brand">
                          {s}
                        </Badge>
                      ))}
                    </div>

                    {/* New clinical badges */}
                    <div className="flex flex-wrap justify-center gap-1">
                      {c.crisisCompetent && (
                        <Badge variant="warning" className="text-xs">
                          <Shield className="mr-1 inline h-3 w-3" />
                          Khủng hoảng
                        </Badge>
                      )}
                      {c.maxSeverity && (
                        <Badge variant="info" className="text-xs">
                          Max: {c.maxSeverity}
                        </Badge>
                      )}
                    </div>

                    <div className="pt-2">
                      <div className="cbt-stat-card-value text-2xl">
                        {formatVND(c.pricePerSession)}
                      </div>
                      <div className="text-xs text-[var(--color-muted)]">/ buổi</div>
                    </div>
                    <Link to={`/counselors/${c.id}`} className="cbt-btn-pill mt-2 w-full text-sm">
                      Xem chi tiết
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  )
}