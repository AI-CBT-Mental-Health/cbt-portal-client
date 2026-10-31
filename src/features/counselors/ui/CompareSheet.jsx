import { X } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router-dom'

import { counselorInitials, matchTone } from '../domain/matchTone'

import { formatVND } from '@/core/format'
import { useSheetGesture } from '@/shared/motion/useSheetGesture'

function CompareField({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-slate-900">
        {value || <span className="text-slate-300">—</span>}
      </dd>
    </div>
  )
}

/**
 * Bottom sheet comparing 2-3 counselors. Drag the header down (or flick) to
 * dismiss; Escape, the close button and a scrim tap animate out the same way.
 */
export function CompareSheet({ counselors, onClose }) {
  const { sheetRef, scrimRef, requestClose, handleProps } = useSheetGesture({ onClose })

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && requestClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [requestClose])

  const columns = counselors.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-3'

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-end justify-center overflow-hidden sm:p-4 sm:pb-0"
      onClick={(e) => e.target === e.currentTarget && requestClose()}
    >
      <div
        ref={scrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-slate-900/40"
      />
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="So sánh tham vấn viên"
        className="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[1.75rem] bg-white shadow-2xl will-change-transform"
      >
        <div
          {...handleProps}
          className="cursor-grab select-none px-6 pb-3 pt-2 active:cursor-grabbing"
        >
          <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300" aria-hidden="true" />
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
              So sánh {counselors.length} tham vấn viên
            </h2>
            <button
              type="button"
              onClick={requestClose}
              aria-label="Đóng"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-transform duration-100 active:scale-90"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="ed-scroll-sm min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className={`grid grid-cols-1 gap-4 px-6 pb-6 ${columns}`}>
            {counselors.map((c) => {
              const hasScore = typeof c.matchScore === 'number'
              return (
                <section key={c.id} className="rounded-3xl bg-slate-50 p-5">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-600"
                      aria-hidden="true"
                    >
                      {counselorInitials(c.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-semibold leading-tight text-slate-900">
                        {c.fullName}
                      </h3>
                      <p className="text-xs text-slate-500">{c.title}</p>
                    </div>
                  </div>

                  <div className={`mt-5 ${matchTone(c.matchScore).text}`}>
                    <div className="text-5xl font-bold leading-none tracking-[-0.04em] tabular-nums">
                      {hasScore ? c.matchScore : '—'}
                      {hasScore ? <span className="ml-0.5 text-xl text-slate-400">%</span> : null}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Mức phù hợp</div>
                  </div>

                  <dl className="mt-5 space-y-3 border-t border-slate-900/[0.06] pt-4">
                    <CompareField label="Chuyên môn" value={c.specialty?.join(', ')} />
                    <CompareField label="Kinh nghiệm" value={`${c.experience}+ năm`} />
                    <CompareField label="Đánh giá" value={c.rating} />
                    <CompareField label="Phí / buổi" value={formatVND(c.pricePerSession)} />
                    <CompareField label="Vị trí" value={c.location} />
                    <CompareField label="Ngôn ngữ" value={c.languages?.join(', ')} />
                    <CompareField label="Phương pháp" value={c.treatmentModalities?.join(', ')} />
                    <CompareField
                      label="Đủ năng lực xử lý khủng hoảng"
                      value={c.crisisCompetent ? 'Có' : 'Không'}
                    />
                    <CompareField label="Mức độ tối đa" value={c.maxSeverity} />
                  </dl>

                  <Link
                    to={`/client/counselors/${c.id}`}
                    className="mt-5 flex w-full items-center justify-center rounded-full bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-transform duration-100 active:scale-[0.97]"
                  >
                    Xem hồ sơ
                  </Link>
                </section>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
