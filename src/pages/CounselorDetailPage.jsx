import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import { formatVND } from '@/core/format'
import { RequestConnectionModal } from '@/features/connection-requests/ui/RequestConnectionModal'
import { useCounselor } from '@/features/counselors/data/useCounselors'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file CounselorDetailPage — Chi tiết tham vấn viên.
 *
 * Design: editorial profile — header với avatar + tên serif, 5 sections
 * biography / specialty / education / certifications / methods, sidebar với
 * price + CTA. Đặt bên trong DashboardShell (client route) nên header
 * có auth context.
 *
 * Dùng route `/client/counselors/:id` (bên trong DashboardShell) để
 * header hiển thị nav đúng role. Link quay về `/client/counselors`.
 */
export function CounselorDetailPage() {
  const { id } = useParams()
  const { data: counselor, isLoading, error } = useCounselor(id)
  const [requestOpen, setRequestOpen] = useState(false)

  const user = getCurrentUser()
  const canRequest = user?.role === 'client'

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p className="text-[14px] text-slate-500">Đang tải…</p>
      </div>
    )
  }

  if (error || !counselor) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center">
        <p
          className="text-[22px] font-medium text-slate-400"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          Không tìm thấy tham vấn viên.
        </p>
        <p className="mt-2 text-[14px] text-slate-500">
          Tham vấn viên này không tồn tại hoặc đã bị xóa.
        </p>
        <Link
          to="/client/counselors"
          className="mt-6 inline-flex items-center gap-1 text-[14px] font-medium text-brand-700 transition hover:gap-2"
        >
          ← Quay lại danh sách
        </Link>
      </div>
    )
  }

  return (
    <div className="relative">
      <style>{`
        @keyframes ed-rise {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes ed-fade {
          from { opacity: 0; } to { opacity: 1; }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
      `}</style>

      <div className="mx-auto max-w-5xl">
        {/* ─── Back link + header ─── */}
        <section className="ed-rise border-b border-slate-200 pb-8">
          <Link
            to="/client/counselors"
            className="mb-6 inline-flex items-center gap-1 text-[13px] text-slate-500 transition hover:text-slate-900"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M13 8H3M7 4l-4 4 4 4" />
            </svg>
            Quay lại danh sách
          </Link>

          <div className="grid gap-8 sm:grid-cols-12 sm:items-start">
            {/* Avatar + initials */}
            <div className="sm:col-span-1">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-full text-[22px] font-semibold"
                style={{ backgroundColor: '#f1f5f9', color: '#475569' }}
              >
                {counselor.fullName
                  ?.split(' ')
                  .slice(-2)
                  .map((s) => s.charAt(0))
                  .join('')
                  .toUpperCase() || 'TV'}
              </div>
            </div>

            {/* Tên + meta */}
            <div className="sm:col-span-7">
              <h1
                className="text-[36px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {counselor.fullName}
              </h1>
              <p className="mt-1 text-[15px] text-slate-500">{counselor.title}</p>

              {/* Indicators inline */}
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-slate-600">
                <span className="flex items-center gap-1">
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" fill="currentColor">
                    <path d="M8 0l2.4 4.8 5.3.8-3.8 3.7.9 5.3L8 12.1l-4.8 2.5.9-5.3-3.8-3.7 5.3-.8z" />
                  </svg>
                  {counselor.rating}
                </span>
                <span>{counselor.totalSessions} phiên</span>
                <span>{counselor.experience} năm kinh nghiệm</span>
                {counselor.crisisCompetent && (
                  <span className="border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-rose-700">
                    Crisis
                  </span>
                )}
              </div>
            </div>

            {/* Price sidebar */}
            <div className="sm:col-span-4 sm:text-right">
              <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                Phí mỗi buổi
              </div>
              <div
                className="mt-1 text-[32px] font-medium leading-none text-slate-900"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {formatVND(counselor.pricePerSession)}
              </div>
              <div className="mt-1 text-[12px] text-slate-500">
                Lịch trống: {counselor.nextAvailable}
              </div>
            </div>
          </div>
        </section>

        {/* ─── Bio ─── */}
        <section className="ed-fade border-b border-slate-200 py-8" style={{ animationDelay: '120ms' }}>
          <h2
            className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400"
          >
            Giới thiệu
          </h2>
          <p
            className="text-[16px] leading-relaxed text-slate-700"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {counselor.bio}
          </p>
        </section>

        {/* ─── Specialty ─── */}
        <section className="ed-fade border-b border-slate-200 py-8" style={{ animationDelay: '160ms' }}>
          <h2
            className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400"
          >
            Chuyên môn
          </h2>
          <div className="flex flex-wrap gap-2">
            {counselor.specialty.map((s) => (
              <span
                key={s}
                className="border border-slate-300 px-3 py-1 text-[13px] text-slate-700"
              >
                {s}
              </span>
            ))}
          </div>
          <dl className="mt-5 grid gap-x-8 gap-y-3 text-[14px] text-slate-600 sm:grid-cols-2">
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                Phương pháp
              </dt>
              <dd className="mt-0.5 text-slate-700">{counselor.approach}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                Ngôn ngữ
              </dt>
              <dd className="mt-0.5 text-slate-700">{counselor.languages}</dd>
            </div>
            {counselor.location && (
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                  Vị trí
                </dt>
                <dd className="mt-0.5 text-slate-700">{counselor.location}</dd>
              </div>
            )}
          </dl>
        </section>

        {/* ─── Education + Certifications side by side ─── */}
        <section className="ed-fade border-b border-slate-200 py-8" style={{ animationDelay: '200ms' }}>
          <div className="grid gap-8 sm:grid-cols-2">
            {/* Education */}
            {counselor.education?.length > 0 && (
              <div>
                <h2
                  className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400"
                >
                  Học vấn
                </h2>
                <ol className="space-y-4">
                  {counselor.education.map((e, i) => (
                    <li key={i} className="flex gap-3">
                      <div className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-400" aria-hidden="true" />
                      <div>
                        <div
                          className="text-[15px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {e.degree}
                        </div>
                        <div className="text-[12px] text-slate-500">
                          {e.institution} · {e.year}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Certifications */}
            {counselor.certifications?.length > 0 && (
              <div>
                <h2
                  className="mb-4 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400"
                >
                  Chứng chỉ
                </h2>
                <ol className="space-y-3">
                  {counselor.certifications.map((cert, i) => (
                    <li key={i} className="flex items-start gap-2 text-[14px] text-slate-700">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[9px] font-bold text-brand-700">
                        ✓
                      </span>
                      {cert}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>

        {/* ─── Methods + population ─── */}
        {(counselor.treatmentModalities?.length > 0 ||
          counselor.populationSuitability?.length > 0) && (
          <section
            className="ed-fade border-b border-slate-200 py-8"
            style={{ animationDelay: '240ms' }}
          >
            <div className="grid gap-8 sm:grid-cols-2">
              {counselor.treatmentModalities?.length > 0 && (
                <div>
                  <h2 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                    Phương pháp
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {counselor.treatmentModalities.map((m) => (
                      <span key={m} className="text-[13px] text-slate-700">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {counselor.populationSuitability?.length > 0 && (
                <div>
                  <h2 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                    Đối tượng phù hợp
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {counselor.populationSuitability.map((p) => (
                      <span key={p} className="text-[13px] text-slate-700">
                        {p === 'adolescents' && 'Thanh thiếu niên'}
                        {p === 'adults' && 'Người trưởng thành'}
                        {p === 'older_adults' && 'Người cao tuổi'}
                        {p === 'veterans' && 'Cựu chiến binh'}
                        {p === 'perinatal' && 'Phụ nữ sau sinh'}
                        {p === 'telehealth_ok' && 'Tư vấn từ xa'}
                        {p === 'comorbidity_ok' && 'Đồng bệnh'}
                        {p === 'axis_ii_ok' && 'Rối loạn nhân cách'}
                        {!['adolescents','adults','older_adults','veterans','perinatal','telehealth_ok','comorbidity_ok','axis_ii_ok'].includes(p) && p}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Severity + crisis */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="border border-slate-200 p-3 text-[13px]">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                  Mức độ tối đa nhận
                </span>
                <div className="mt-1 font-medium text-slate-900">{counselor.maxSeverity}</div>
              </div>
              <div className="border border-slate-200 p-3 text-[13px]">
                <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-400">
                  Khủng hoảng
                </span>
                <div className="mt-1 font-medium text-slate-900">
                  {counselor.crisisCompetent ? 'Có thể xử lý' : 'Không'}
                </div>
              </div>
            </div>

            {counselor.sessionFormats?.length > 0 && (
              <p className="mt-4 text-[13px] text-slate-500">
                Hình thức: {counselor.sessionFormats.join(', ')}
              </p>
            )}
          </section>
        )}

        {/* ─── CTA sidebar ─── */}
        <section
          className="ed-fade border-t border-slate-200 pt-8"
          style={{ animationDelay: '280ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                Phí mỗi buổi
              </div>
              <div
                className="text-[32px] font-medium leading-none"
                style={{ fontFamily: 'var(--font-serif)' }}
              >
                {formatVND(counselor.pricePerSession)}
              </div>
              <div className="mt-1 text-[12px] text-slate-500">
                Lịch trống sớm nhất: {counselor.nextAvailable}
              </div>
            </div>
            {canRequest ? (
              <button
                type="button"
                onClick={() => setRequestOpen(true)}
                className="inline-flex h-12 items-center gap-2 border-2 border-slate-900 bg-slate-900 px-8 text-[14px] font-medium text-white transition hover:bg-brand-700 hover:border-brand-700"
              >
                Yêu cầu kết nối
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
            ) : (
              <Link
                to={`/login?next=${encodeURIComponent(`/client/counselors/${id}`)}`}
                className="inline-flex h-12 items-center gap-2 border-2 border-slate-900 px-8 text-[14px] font-medium text-slate-900 transition hover:bg-slate-900 hover:text-white"
              >
                Đăng nhập để gửi yêu cầu
              </Link>
            )}
          </div>
        </section>
      </div>

      <RequestConnectionModal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        counselor={counselor}
      />
    </div>
  )
}
