import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { Badge, Card, CardContent } from '@/components/ui'
import { formatVND } from '@/core/format'
import { useCounselors } from '@/features/counselors/data/useCounselors'

/**
 * @file CounselorsPage — Phase 2. Replaces public/counselors/index.html.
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
  const filtered = filter === 'all' ? counselors : counselors.filter((c) => c.specialty.some((s) => s.toLowerCase().includes(filter.toLowerCase())))

  return (
    <>
      <section className="bg-gradient-to-br from-[var(--color-brand-50)] to-white py-12">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <Badge variant="brand" className="mb-3">
            Tham vấn viên
          </Badge>
          <h1 className="text-4xl font-bold sm:text-5xl">Đội ngũ tham vấn viên</h1>
          <p className="mt-3 text-lg text-[var(--color-muted)]">
            Được đào tạo chuyên sâu về CBT, có chứng chỉ hành nghề và nhiều năm kinh nghiệm
          </p>
        </div>
      </section>

      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                className={
                  'rounded-full border px-4 py-2 text-sm font-medium transition-colors ' +
                  (filter === c
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
                    : 'border-[var(--color-border)] bg-white text-[var(--color-text)] hover:bg-[var(--color-surface-2)]')
                }
              >
                {c === 'all' ? 'Tất cả' : c}
              </button>
            ))}
          </div>

          {isLoading ? (
            <p className="text-center text-[var(--color-muted)]">Đang tải...</p>
          ) : filtered.length === 0 ? (
            <p className="text-center text-[var(--color-muted)]">Không tìm thấy tham vấn viên phù hợp với bộ lọc này.</p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((c) => (
                <Card key={c.id} className="overflow-hidden">
                  <img src={c.avatar} alt={c.fullName} className="h-48 w-full object-cover" />
                  <CardContent className="space-y-2 p-5">
                    <h3 className="text-lg font-semibold">{c.fullName}</h3>
                    <p className="text-sm text-[var(--color-muted)]">{c.title}</p>
                    <p className="text-sm">⭐ {c.rating} · {c.totalSessions} phiên</p>
                    <div className="flex flex-wrap gap-1">
                      {c.specialty.slice(0, 3).map((s) => (
                        <Badge key={s} variant="brand">
                          {s}
                        </Badge>
                      ))}
                    </div>
                    <div className="text-lg font-semibold text-[var(--color-brand-700)]">
                      {formatVND(c.pricePerSession)} <span className="text-xs font-normal text-[var(--color-muted)]">/ buổi</span>
                    </div>
                    <Link to={`/counselors/${c.id}`}>
                      <span className="mt-2 inline-block rounded-md bg-[var(--gradient-eduwell)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">
                        Xem chi tiết
                      </span>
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