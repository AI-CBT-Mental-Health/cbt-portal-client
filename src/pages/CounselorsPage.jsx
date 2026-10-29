import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { ClosingCta } from '@/components/ui/closing-cta'
import { CounselorCard } from '@/components/ui/counselor-card'
import { EditorialKeyframes, EditorialTabBar } from '@/components/ui/editorial'
import { PageHero, PageHeroStat } from '@/components/ui/page-hero'
import { useCounselors } from '@/features/counselors/data/useCounselors'

export function CounselorsPage() {
  const { data, isLoading } = useCounselors()
  const counselors = useMemo(() => data?.counselors || [], [data])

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

  const tabs = categories.map((c) => ({
    id: c,
    label: c === 'all' ? 'Tất cả' : c,
  }))

  return (
    <>
      <EditorialKeyframes />

      <PageHero
        id="counselors-title"
        eyebrow="Tham vấn viên"
        title="Người bạn có thể"
        em="tin."
        description="Tất cả đều có chứng chỉ hành nghề, được đào tạo chuyên sâu về CBT và qua đánh giá phù hợp với từng nhóm thân chủ. Bạn chọn người mình thấy dễ nói chuyện nhất."
        aside={
          <>
            <PageHeroStat value={counselors.length || '—'} label="Tham vấn viên đang hoạt động" />
            <Link
              to="/register"
              className="inline-flex min-h-12 items-center rounded-full px-5 text-base font-semibold text-brand-700 transition-[transform,background-color] duration-150 hover:bg-brand-50 active:scale-[0.97]"
            >
              Đăng ký để kết nối
            </Link>
          </>
        }
      />

      <section className="bg-white pb-20 lg:pb-28" aria-label="Danh sách tham vấn viên">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <EditorialTabBar
            tabs={tabs}
            active={filter}
            onChange={setFilter}
            counter={{ count: filtered.length, suffix: `/ ${counselors.length}` }}
          />

          <div className="mt-8">
            {isLoading ? (
              <p className="py-10 text-center text-slate-600" role="status">
                Đang tải…
              </p>
            ) : filtered.length === 0 ? (
              <p className="py-10 text-center text-slate-600">
                Chưa có ai trong chuyên môn này. Hãy chọn &quot;Tất cả&quot; hoặc quay lại sau.
              </p>
            ) : (
              <ul className="cbt-stagger grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((c) => (
                  <li key={c.id} className="flex">
                    <CounselorCard counselor={c} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <ClosingCta
        id="counselors-cta-title"
        title="Chưa biết chọn ai?"
        description="Làm bài PHQ-9 để nhận gợi ý tham vấn viên phù hợp với tình trạng của bạn."
        primary={{ to: '/register', label: 'Làm bài đánh giá' }}
        secondary={{ to: '/contact', label: 'Hỏi đội ngũ MIND' }}
      />
    </>
  )
}
