import { Award, Briefcase, Star, Shield } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { SmartImage } from '@/components/ui'
import {
  EditorialKeyframes,
  EditorialRow,
  EditorialRowList,
  EditorialTabBar,
} from '@/components/ui/editorial'
import { avatarColor, avatarInitials, formatVND } from '@/core/format'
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

      {/* Hero — title ngắn, prose lead, counter bên phải */}
      <section className="border-b border-slate-200">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="ed-rise lg:col-span-8">
            <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500">
              Tham vấn viên
            </div>
            <h1
              className="mt-4 text-[64px] font-medium leading-[0.95] tracking-[-0.025em] text-slate-900 lg:text-[80px]"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Người bạn có thể{' '}
              <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
                tin.
              </em>
            </h1>
            <p
              className="mt-6 max-w-2xl text-[20px] leading-[1.5] text-slate-700"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              Tất cả đều có chứng chỉ hành nghề, đào tạo chuyên sâu CBT, và đã
              qua đánh giá population suitability. Bạn chọn người mình thấy dễ
              nói chuyện nhất.
            </p>
          </div>
          <div className="ed-fade flex flex-col items-end justify-end text-right lg:col-span-4" style={{ animationDelay: '120ms' }}>
            <div
              className="text-[80px] font-medium leading-none tracking-[-0.025em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {counselors.length || '—'}
            </div>
            <div className="mt-2 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
              Tham vấn viên đang hoạt động
            </div>
            <Link
              to="/register"
              className="mt-6 inline-flex items-center gap-1 border-b-2 border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              Đăng ký để kết nối →
            </Link>
          </div>
        </div>
      </section>

      {/* Photo strip — đặt ngay dưới hero, trước filter. Dùng ảnh 16:5 ngang
          để phá nhịp text-only và visualise chủ đề peer-support. */}
      <section className="border-b border-slate-200">
        <div className="mx-auto max-w-6xl px-4 pb-10 pt-2 sm:px-6 lg:px-8">
          <SmartImage
            src="/images/counselors/peer-support-1.jpg"
            alt="Hai bạn trẻ hỗ trợ lẫn nhau — tham vấn viên đồng hành cùng bạn"
            w={1280}
            h={400}
            crop="fill"
            className="aspect-[16/5] w-full rounded-md"
          />
        </div>
      </section>

      {/* Filter + List */}
      <section className="py-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <EditorialTabBar
            tabs={tabs}
            active={filter}
            onChange={setFilter}
            counter={{ count: filtered.length, suffix: `/ ${counselors.length}` }}
          />

          <div className="mt-10">
            {isLoading ? (
              <div className="py-10 text-center text-[14px] text-slate-400">Đang tải…</div>
            ) : filtered.length === 0 ? (
              <div className="py-10 text-center text-[14px] text-slate-400">
                Không ai trong chuyên môn này — thử chọn "Tất cả" hoặc quay lại sau.
              </div>
            ) : (
              <EditorialRowList stagger={80} increment={40} className="border-t border-slate-200">
                {filtered.map((c) => (
                  <EditorialRow key={c.id} size="lg" interactive>
                    <Link to={`/counselors/${c.id}`} className="grid grid-cols-12 items-center gap-4">
                      <div className="col-span-2 sm:col-span-1">
                        <div
                          className="flex h-12 w-12 items-center justify-center text-[14px] font-medium"
                          style={{
                            backgroundColor: avatarColor(c.fullName),
                            color: '#fff',
                          }}
                        >
                          {avatarInitials(c.fullName)}
                        </div>
                      </div>
                      <div className="col-span-10 sm:col-span-5">
                        <div
                          className="text-[20px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {c.fullName}
                        </div>
                        <div className="mt-0.5 text-[13px] text-slate-500">{c.title}</div>
                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[12px] text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                            {c.rating}
                          </span>
                          <span aria-hidden="true" className="h-px w-2 bg-slate-300" />
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3 w-3" />
                            {c.experience} năm
                          </span>
                          <span aria-hidden="true" className="h-px w-2 bg-slate-300" />
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3 w-3" />
                            {c.totalSessions} phiên
                          </span>
                          {c.crisisCompetent && (
                            <span className="ml-1 inline-flex items-center gap-1 border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-rose-700">
                              <Shield className="h-2.5 w-2.5" />
                              Crisis
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="col-span-6 sm:col-span-3">
                        <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
                          Phí / buổi
                        </div>
                        <div
                          className="mt-0.5 text-[22px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {formatVND(c.pricePerSession)}
                        </div>
                      </div>
                      <div className="col-span-6 flex items-center justify-end text-[14px] font-medium text-slate-700 sm:col-span-3">
                        Xem hồ sơ <span className="ml-2 transition group-hover:translate-x-1">→</span>
                      </div>
                    </Link>
                  </EditorialRow>
                ))}
              </EditorialRowList>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
