import { Link } from 'react-router-dom'
import { ArrowRight, Award, Briefcase, Star } from 'lucide-react'

import {
  Badge,
  Card,
  CardContent,
  SectionHeading,
} from '@/components/ui'
import { formatVND } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { rankCounselors } from '@/features/matching/domain/matcher'

/**
 * @file ClientCounselorsPage — counselors list với match score.
 */
export function ClientCounselorsPage() {
  const { data, isLoading } = useCounselors()
  const counselors = data?.counselors || []
  const ranked = rankCounselors(
    counselors.map((c) => ({ ...c, available: true, courseCount: 3 })),
    { specialtyNeeded: ['Trầm cảm', 'Lo âu'] },
    6,
  )

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Matching</h6>
        <h4>Tham vấn viên <em>phù hợp</em></h4>
        <p>Được xếp hạng theo nhu cầu, chuyên môn và điểm phù hợp với bạn.</p>
      </div>

      {isLoading ? (
        <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
      ) : (
        <div className="cbt-stagger grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ranked.map((c) => (
            <Card key={c.id} interactive className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <div className="cbt-avatar-ring h-14 w-14 shrink-0">
                    <img src={c.avatar} alt={c.fullName} className="h-full w-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="truncate font-bold">{c.fullName}</h3>
                    <p className="truncate text-sm text-[var(--color-muted)]">{c.title}</p>
                    <div className="mt-1.5">
                      <Badge variant="brand" className="font-bold">
                        ⭐ Match: {c.matchScore}%
                      </Badge>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.specialty.slice(0, 3).map((s) => (
                    <Badge key={s} variant="brand">
                      {s}
                    </Badge>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-3 text-xs text-[var(--color-muted)]">
                  <span className="flex items-center gap-1">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {c.rating}
                  </span>
                  <span className="flex items-center gap-1">
                    <Briefcase className="h-3 w-3" /> {c.totalSessions} phiên
                  </span>
                  <span className="flex items-center gap-1">
                    <Award className="h-3 w-3" /> {c.experience} năm
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between">
                  <div className="cbt-stat-card-value text-xl">{formatVND(c.pricePerSession)}</div>
                  <Link
                    to={`/counselors/${c.id}`}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all duration-200 hover:gap-2 hover:text-brand-700"
                  >
                    Xem <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                <div className="text-xs text-[var(--color-muted)]">/ buổi</div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
