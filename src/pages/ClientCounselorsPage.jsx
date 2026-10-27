import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui'
import { formatVND } from '@/core/format'
import { useAiMatching } from '@/features/ai/data/useAi'
import { SupervisorChatCard } from '@/features/chat/ui/SupervisorChatCard'
import { useCounselorFallback, useRankedCounselors } from '@/features/counselors/data/useCounselors'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

/**
 * @file ClientCounselorsPage — ranked counselors với match breakdown + compare.
 *
 * Xếp hạng do BE tính (`GET /counselors/match/ranked`, thuật toán 7 trọng số
 * nằm ở `modules/matching/domain/matcher.ts`).
 *
 * Design: editorial list layout — mỗi counselor là 1 row với match score ở
 * phải (như số trang trong tạp chí), compare là modal với typography chứ
 * không phải table.
 */
export function ClientCounselorsPage() {
  const location = useLocation()

  /**
   * Người dùng chủ động bỏ qua bộ lọc/ranking để xem TOÀN BỘ tham vấn viên.
   * Fallback mặc định chỉ kích hoạt khi ranking rỗng; `showAll` cho phép
   * xem danh sách đầy đủ ngay cả khi ranking có kết quả.
   *
   * ⚠️ PHẢI khai báo TRƯỚC `needsFallback` (dòng dùng `showAll` ở phía
   * trên) — `const` trong JS bị TDZ, dùng trước khi khai báo sẽ throw
   * `ReferenceError: Cannot access 'showAll' before initialization` và làm
   * trang trắng.
   */
  const [showAll, setShowAll] = useState(false)

  const persistedContext = (() => {
    try {
      const raw = sessionStorage.getItem('cbt-intake-context')
      return raw ? JSON.parse(raw) : {}
    } catch {
      return {}
    }
  })()
  const intakeContext = location.state || persistedContext || {}

  const phqScore = intakeContext.phqResult?.score
  const crisis = intakeContext.phqResult?.crisis ?? false

  const {
    data,
    isLoading,
    isError: isRankedError,
  } = useRankedCounselors({
    phq9Score: phqScore,
    crisis,
    specialtyNeeded: intakeContext.specialtyNeeded,
    populations: intakeContext.populations,
    preferredFormat: 'video',
    intakeText: intakeContext.intakeText,
    ageGroup: intakeContext.ageGroup,
    limit: 6,
  })
  const ranked = useMemo(() => data?.counselors ?? [], [data])

  /**
   * Fallback: khi matching không trả về ai (chưa có đánh giá, đã decline hết,
   * hoặc hệ thống chưa có dữ liệu bác sĩ) → lấy danh sách công khai để
   * client vẫn có người để chọn. Không hiển thị trang trống.
   */
  const needsFallback = !isLoading && (ranked.length === 0 || showAll)
  const {
    data: fallbackData,
    isLoading: isFallbackLoading,
    isError: isFallbackError,
    refetch: refetchFallback,
  } = useCounselorFallback({ enabled: needsFallback })
  const fallbackCounselors = useMemo(() => fallbackData?.counselors ?? [], [fallbackData])
  const isFallback = !showAll && needsFallback && fallbackCounselors.length > 0

  /**
   * Danh sách hiển thị: xếp hạng nếu có; nếu không có hoặc người dùng bấm
   * "Xem tất cả" → fallback danh sách công khai.
   */
  const displayList = useMemo(() => {
    if (showAll && fallbackCounselors.length > 0) return fallbackCounselors
    return ranked.length > 0 ? ranked : fallbackCounselors
  }, [ranked, fallbackCounselors, showAll])

  const intakeText = intakeContext.intakeText
  const aiMatching = useAiMatching()
  const aiRationale = aiMatching.data?.matchRationale
  const aiSpecialties = aiMatching.data?.suggestedSpecialties ?? []

  useEffect(() => {
    if (intakeText && intakeText.trim().length > 0 && !aiMatching.data && !aiMatching.isPending) {
      aiMatching.mutate({
        intakeText,
        phq9Score: phqScore,
        ageGroup: intakeContext.ageGroup,
        crisisFlag: crisis,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intakeText])

  const [compareIds, setCompareIds] = useState([])
  const [showCompare, setShowCompare] = useState(false)

  const toggleCompare = (id) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length < 3 ? [...prev, id] : prev,
    )
  }

  const compareList = displayList.filter((c) => compareIds.includes(c.id))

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
        @keyframes ed-overlay-in {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes ed-scale-in {
          from { opacity: 0; transform: scale(0.96) translateY(8px); }
          to   { opacity: 1; transform: scale(1) translateY(0); }
        }
        .ed-rise { animation: ed-rise 0.55s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-fade { animation: ed-fade 0.6s ease-out both; }
        .ed-overlay-in { animation: ed-overlay-in 0.2s ease-out both; }
        .ed-scale-in   { animation: ed-scale-in 0.3s cubic-bezier(0.2, 0.7, 0.2, 1) both; }
        .ed-divider {
          background: linear-gradient(to bottom, transparent 0, rgba(15,23,42,0.08) 12%, rgba(15,23,42,0.08) 88%, transparent 100%);
        }
      `}</style>

      <div className="mx-auto max-w-5xl">
        {/* ─── Editorial header ─── */}
        <section className="ed-rise pb-8">
          <div className="mb-3 flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.18em] text-slate-500">
            <span className="h-px w-6 bg-slate-400" />
            <span>Xếp hạng · {displayList.length} tham vấn viên</span>
          </div>

          <h1
            className="text-[44px] font-medium leading-[1.05] tracking-[-0.02em] text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            Người phù hợp với
            <br />
            <em className="bg-gradient-to-r from-brand-700 to-emerald-700 bg-clip-text italic text-transparent">
              hồ sơ
            </em>{' '}
            của bạn.
          </h1>

          <p
            className="ed-fade mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600"
            style={{ animationDelay: '180ms' }}
          >
            Được xếp hạng theo chuyên môn, đối tượng phù hợp và điểm phù hợp tổng thể.
            {phqScore != null && (
              <>
                {' '}
                <span className="text-slate-900">
                  PHQ-9: <strong>{phqScore}/27</strong>
                </span>
                {crisis && (
                  <>
                    {' · '}
                    <span className="font-medium text-rose-700">cờ khủng hoảng</span>
                  </>
                )}
              </>
            )}
          </p>
        </section>

        {/* ─── AI rationale (editorial blockquote) ─── */}
        {(aiRationale || aiMatching.isPending) && (
          <section
            className="ed-fade mb-10 border-l-2 border-brand-600/60 pl-5"
            style={{ animationDelay: '220ms' }}
          >
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
              AI phân tích
            </div>
            <p
              className="mt-2 text-[20px] font-medium leading-snug text-slate-800"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {aiMatching.isPending
                ? 'Đang phân tích hồ sơ đánh giá ban đầu của bạn…'
                : `"${aiRationale}"`}
            </p>
            {aiSpecialties.length > 0 && (
              <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-[11px] uppercase tracking-[0.16em] text-slate-400">
                  Chuyên môn gợi ý
                </span>
                {aiSpecialties.map((s) => (
                  <span key={s} className="text-[13px] font-medium text-slate-700">
                    {s}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ─── Lỗi tải danh sách xếp hạng ─── */}
        {(isRankedError || isFallbackError) && (
          <div className="ed-fade mb-8 border-l-2 border-rose-400/70 bg-rose-50/60 py-3 pl-4 pr-3">
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-rose-700">
              {!isFallbackError && isRankedError
                ? 'Không tải được gợi ý'
                : 'Không tải được danh sách'}
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              {isFallbackError
                ? 'Hệ thống chưa tải được danh sách tham vấn viên. Vui lòng thử tải lại.'
                : 'Hệ thống chưa phản hồi danh sách gợi ý. Bạn vẫn có thể xem toàn bộ tham vấn viên hoặc nhờ giám sát viên tư vấn.'}
            </p>
            {isFallbackError && (
              <Button
                className="mt-3"
                variant="outline"
                size="sm"
                onClick={() => refetchFallback()}
              >
                Thử tải lại danh sách
              </Button>
            )}
          </div>
        )}

        {/* ─── Card mở kênh giám sát (luôn hiện trước danh sách) ─── */}
        <section className="ed-fade mb-10" style={{ animationDelay: '240ms' }}>
          <SupervisorChatCard />
        </section>

        {/* ─── Counselor list (editorial rows) ─── */}
        <section>
          {isLoading || (needsFallback && isFallbackLoading) ? (
            <p className="py-10 text-center text-[14px] text-slate-500">Đang tải…</p>
          ) : displayList.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-[15px] font-medium text-slate-700">
                Hiện chưa có tham vấn viên nào trên hệ thống.
              </p>
              <p className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed text-slate-500">
                Vui lòng quay lại sau. Nếu bạn cần hỗ trợ gấp, hãy xem mục{' '}
                <Link
                  to="/client/crisis-support"
                  className="font-medium text-brand-700 underline underline-offset-2"
                >
                  tài nguyên khủng hoảng
                </Link>
                .
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button
                  variant="outline"
                  disabled={isFallbackLoading}
                  onClick={() => {
                    setShowAll(true)
                    refetchFallback()
                  }}
                >
                  {isFallbackLoading ? 'Đang tải danh sách…' : 'Xem tất cả bác sĩ'}
                </Button>
              </div>
              <div className="mx-auto mt-6 max-w-lg text-left">
                <SupervisorChatCard compact />
              </div>
            </div>
          ) : (
            <>
              {/* Banner giải thích vì sao danh sách không có điểm xếp hạng */}
              {isFallback && (
                <div className="mb-6 border-l-2 border-amber-400/70 bg-amber-50/50 py-3 pl-4 pr-3">
                  <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-amber-700">
                    Chưa có gợi ý cá nhân
                  </div>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
                    {aiMatching.isPending
                      ? 'AI đang phân tích hồ sơ của bạn…'
                      : 'Dưới đây là toàn bộ tham vấn viên đang hoạt động. Chúng tôi sẽ tinh chỉnh gợi ý theo hồ sơ của bạn ngay khi phân tích xong.'}
                  </p>
                </div>
              )}

              {/* Nút bỏ qua lọc → xem toàn bộ danh sách */}
              {!showAll && ranked.length > 0 && (
                <div className="mb-6 flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>
                    Xem tất cả bác sĩ
                  </Button>
                </div>
              )}

              {/*
                Khung cuộn phân trang (ScrollView): chiều cao CỐ ĐỊNH + scroll
                snap dọc → mỗi lần cuộn dừng đúng đầu 1 trang, không cắt dở row.

                `role="list"`: Tailwind v4 preflight đặt `list-style: none` cho
                `ol`/`ul` → Safari và một số AT coi `<ol>` không còn là list,
                mất ngữ nghĩa "danh sách" trong accessibility tree.
              */}
              <ScrollView
                label="Danh sách tham vấn viên phù hợp"
                items={displayList}
                renderPage={(pageItems, _pageIndex, offset) => (
                  <ol className="border-t border-slate-200" role="list">
                    {pageItems.map((c, i) => (
                      <CounselorRow
                        key={c.id}
                        counselor={c}
                        // `offset + i` = index gốc trong list → stagger liên tục
                        // qua các trang (nếu dùng `i` thì mỗi trang reset về 0).
                        index={offset + i}
                        isFallback={isFallback}
                        isComparing={compareIds.includes(c.id)}
                        onToggleCompare={() => toggleCompare(c.id)}
                      />
                    ))}
                  </ol>
                )}
              />
            </>
          )}
        </section>

        {/* ─── Compare bar (sticky) ─── */}
        {compareIds.length > 0 && (
          <div className="ed-fade fixed bottom-6 left-1/2 z-30 -translate-x-1/2 border border-slate-900 bg-white shadow-2xl">
            <div className="flex items-center gap-4 px-5 py-3">
              <span className="text-[13px] font-medium text-slate-700">
                Đã chọn {compareIds.length}/3
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-[13px] text-slate-500 transition hover:text-slate-900"
              >
                Xoá hết
              </button>
              <Button
                size="sm"
                variant="brand"
                onClick={() => setShowCompare(true)}
                disabled={compareIds.length < 2}
              >
                So sánh
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ─── Compare modal ─── */}
      {showCompare && compareList.length > 1 && (
        <CompareModal counselors={compareList} onClose={() => setShowCompare(false)} />
      )}
    </div>
  )
}

/* ──────────── Counselor row — editorial list entry ──────────── */
function CounselorRow({ counselor, index, isFallback = false, isComparing, onToggleCompare }) {
  const c = counselor
  /**
   * Fallback list không có `matchScore` (BE chỉ xếp hạng khi có hồ sơ hợp lệ).
   * Không bịa điểm — hiển thị "—" và bỏ màu match.
   */
  const hasScore = typeof c.matchScore === 'number'
  const matchTone = !hasScore
    ? '#94a3b8'
    : c.matchScore >= 80
      ? '#059669'
      : c.matchScore >= 60
        ? '#0891b2'
        : '#d97706'

  return (
    <li
      role="listitem"
      className="ed-rise group relative border-b border-slate-200"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className="grid gap-6 py-6 sm:grid-cols-12 sm:items-center sm:gap-8">
        {/* Compare checkbox */}
        <div className="sm:col-span-1">
          <button
            type="button"
            onClick={onToggleCompare}
            aria-label="Chọn để so sánh"
            aria-pressed={isComparing}
            className={`relative flex h-5 w-5 items-center justify-center border-2 transition ${
              isComparing
                ? 'border-slate-900 bg-slate-900'
                : 'border-slate-300 bg-white hover:border-slate-500'
            }`}
          >
            {isComparing && (
              <svg
                viewBox="0 0 12 12"
                className="h-3 w-3 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 6.5L4.5 9 10 3.5" />
              </svg>
            )}
          </button>
        </div>

        {/* Initials avatar */}
        <div className="sm:col-span-1">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-full text-[14px] font-semibold transition group-hover:scale-105"
            style={{ backgroundColor: '#f1f5f9', color: '#475569' }}
          >
            {c.fullName
              ?.split(' ')
              .slice(-2)
              .map((s) => s.charAt(0))
              .join('')
              .toUpperCase() || 'TV'}
          </div>
        </div>

        {/* Tên + meta + reasons */}
        <div className="sm:col-span-7">
          <h3
            className="text-[20px] font-medium leading-tight text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {c.fullName}
          </h3>
          <p className="mt-0.5 text-[13px] text-slate-500">{c.title}</p>

          {/* Match reasons */}
          {counselor.reasons && counselor.reasons.length > 0 && (
            <ul className="mt-3 space-y-1">
              {counselor.reasons.slice(0, 2).map((r, i) => (
                <li key={i} className="flex items-baseline gap-2 text-[13px] text-slate-600">
                  <span
                    className="inline-block h-1 w-1 shrink-0 translate-y-[-2px] rounded-full"
                    style={{ backgroundColor: matchTone }}
                  />
                  {r}
                </li>
              ))}
            </ul>
          )}

          {/* Fallback: thay "reasons" bằng thông tin cơ bản để row không trống */}
          {isFallback && (!counselor.reasons || counselor.reasons.length === 0) && (
            <p className="mt-3 text-[13px] leading-relaxed text-slate-500">
              {c.title}
              {c.approach ? ` · ${c.approach}` : ''}
            </p>
          )}

          {/* Specialty + indicators */}
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-slate-500">
            {c.specialty?.slice(0, 2).map((s, i) => (
              <span key={s}>
                {i > 0 && <span className="mr-3 text-slate-300">·</span>}
                <span className="text-slate-700">{s}</span>
              </span>
            ))}
            {c.crisisCompetent && (
              <span className="ml-2 inline-flex items-center gap-1 border border-rose-200 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-rose-700">
                Khủng hoảng
              </span>
            )}
          </div>
        </div>

        {/* Match score + price + CTA */}
        <div className="sm:col-span-3 sm:text-right">
          <div
            className="text-[40px] font-medium leading-none tabular-nums"
            style={{ fontFamily: 'var(--font-serif)', color: matchTone }}
          >
            {hasScore ? c.matchScore : '—'}
            {hasScore && <span className="ml-0.5 text-base text-slate-400">%</span>}
          </div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.16em] text-slate-400">
            {hasScore ? 'Mức phù hợp' : 'Chưa xếp hạng'}
          </div>
          <div className="mt-3 text-[15px] font-medium text-slate-700 tabular-nums">
            {formatVND(c.pricePerSession)}
            <span className="ml-1 text-[11px] text-slate-400">/ buổi</span>
          </div>
          <Link
            to={`/client/counselors/${c.id}`}
            className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-slate-900 transition hover:gap-2 hover:text-brand-700"
          >
            Xem hồ sơ
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </Link>
        </div>
      </div>
    </li>
  )
}

/* ──────────── Compare modal — editorial layout, không table ──────────── */
function CompareModal({ counselors, onClose }) {
  // Đóng khi click overlay hoặc nhấn Escape
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose?.()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="presentation"
      className="ed-overlay-in fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div className="ed-scale-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-baseline justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
              So sánh
            </div>
            <h2
              className="mt-1 text-[24px] font-medium tracking-[-0.01em] text-slate-900"
              style={{ fontFamily: 'var(--font-serif)' }}
            >
              {counselors.length} tham vấn viên
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center text-slate-500 transition hover:text-slate-900"
            aria-label="Đóng"
          >
            <svg
              viewBox="0 0 16 16"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            >
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>

        {/* Body — grid 2-3 cột, mỗi counselor là 1 column typography */}
        <div className="ed-scroll-sm min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div
            className={`grid grid-cols-1 gap-0 divide-y divide-slate-200 ${counselors.length === 2 ? 'sm:grid-cols-2 sm:divide-x sm:divide-y-0' : 'sm:grid-cols-2 lg:grid-cols-3 sm:divide-x sm:divide-y-0'}`}
          >
            {counselors.map((c) => (
              <div key={c.id} className="px-6 py-6">
                {/* Initials */}
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-[16px] font-semibold text-slate-600">
                  {c.fullName
                    ?.split(' ')
                    .slice(-2)
                    .map((s) => s.charAt(0))
                    .join('')
                    .toUpperCase() || 'TV'}
                </div>

                <h3
                  className="mt-4 text-[18px] font-medium text-slate-900"
                  style={{ fontFamily: 'var(--font-serif)' }}
                >
                  {c.fullName}
                </h3>
                <p className="mt-0.5 text-[12px] text-slate-500">{c.title}</p>

                {/* Match score */}
                <div className="mt-5 border-t border-slate-200 pt-4">
                  <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-400">
                    Mức phù hợp
                  </div>
                  <div
                    className="mt-1 text-[36px] font-medium leading-none tabular-nums"
                    style={{
                      fontFamily: 'var(--font-serif)',
                      color:
                        typeof c.matchScore !== 'number'
                          ? '#94a3b8'
                          : c.matchScore >= 80
                            ? '#059669'
                            : c.matchScore >= 60
                              ? '#0891b2'
                              : '#d97706',
                    }}
                  >
                    {typeof c.matchScore === 'number' ? c.matchScore : '—'}
                    {typeof c.matchScore === 'number' && (
                      <span className="ml-0.5 text-base text-slate-400">%</span>
                    )}
                  </div>
                </div>

                {/* Fields list */}
                <dl className="mt-5 space-y-3 border-t border-slate-200 pt-4">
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
                  className="mt-6 inline-flex w-full items-center justify-center border border-slate-900 px-4 py-2 text-[13px] font-medium text-slate-900 transition hover:bg-slate-900 hover:text-white"
                >
                  Xem hồ sơ
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function CompareField({ label, value }) {
  return (
    <div>
      <dt className="text-[10px] font-medium uppercase tracking-[0.16em] text-slate-400">
        {label}
      </dt>
      <dd className="mt-0.5 text-[14px] text-slate-900">
        {value || <span className="text-slate-300">—</span>}
      </dd>
    </div>
  )
}
