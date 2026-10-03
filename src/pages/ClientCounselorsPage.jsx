import { Link } from 'react-router-dom'

import { Badge, Card, CardContent } from '@/components/ui'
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
      <div>
        <h1 className="text-2xl font-bold">Tham vấn viên phù hợp</h1>
        <p className="text-[var(--color-muted)]">Được xếp hạng theo nhu cầu và điểm phù hợp</p>
      </div>
      {isLoading ? (
        <p>Đang tải...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ranked.map((c) => (
            <Card key={c.id}>
              <CardContent className="p-5">
                <div className="flex items-start gap-3">
                  <img src={c.avatar} alt={c.fullName} className="h-14 w-14 rounded-full object-cover" />
                  <div className="flex-1">
                    <h3 className="font-semibold">{c.fullName}</h3>
                    <p className="text-sm text-[var(--color-muted)]">{c.title}</p>
                    <div className="mt-1">
                      <Badge variant="brand">⭐ Match: {c.matchScore}%</Badge>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  {c.specialty.slice(0, 3).map((s) => (
                    <Badge key={s} variant="brand">{s}</Badge>
                  ))}
                </div>
                <div className="mt-3 text-sm">⭐ {c.rating} · {c.totalSessions} phiên</div>
                <div className="mt-1 font-semibold text-[var(--color-brand-700)]">
                  {formatVND(c.pricePerSession)} / buổi
                </div>
                <Link to={`/counselors/${c.id}`} className="mt-3 inline-block text-sm text-[var(--color-brand-600)] hover:underline">
                  Xem chi tiết →
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}