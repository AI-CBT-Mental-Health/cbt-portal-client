import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { Button } from '@/components/ui'
import { useAiMatching } from '@/features/ai/data/useAi'
import { SupervisorChatCard } from '@/features/chat/ui/SupervisorChatCard'
import { useCounselorFallback, useRankedCounselors } from '@/features/counselors/data/useCounselors'
import { CompareSheet } from '@/features/counselors/ui/CompareSheet'
import { CounselorRow } from '@/features/counselors/ui/CounselorRow'
import { TopMatchHero } from '@/features/counselors/ui/TopMatchHero'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

const MAX_COMPARE = 3

function readPersistedIntake() {
  try {
    const raw = sessionStorage.getItem('cbt-intake-context')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function Notice({ tone, title, children }) {
  const palette = tone === 'error' ? 'bg-rose-50 text-rose-900' : 'bg-amber-50 text-amber-900'
  return (
    <div className={`cbt-surface ed-fade mb-6 p-5 ${palette}`} role="status">
      <p className="text-[15px] font-semibold">{title}</p>
      <p className="mt-1 text-sm leading-relaxed opacity-80">{children}</p>
    </div>
  )
}

/**
 * @file ClientCounselorsPage — ranked counselors với match breakdown + compare.
 *
 * Xếp hạng do BE tính (`GET /counselors/match/ranked`, thuật toán 7 trọng số
 * nằm ở `modules/matching/domain/matcher.ts`).
 *
 * Nhân vật chính: tham vấn viên phù hợp nhất, điểm match là con số lớn nhất
 * trên màn hình. Những người còn lại nằm trong một danh sách inset grouped;
 * compare là sheet bo góc.
 */
export function ClientCounselorsPage() {
  const location = useLocation()

  /**
   * Người dùng chủ động bỏ qua ranking để xem TOÀN BỘ tham vấn viên.
   *
   * ⚠️ PHẢI khai báo TRƯỚC `needsFallback` — `const` bị TDZ, dùng trước khi
   * khai báo sẽ throw ReferenceError và làm trang trắng.
   */
  const [showAll, setShowAll] = useState(false)

  const intakeContext = location.state || readPersistedIntake() || {}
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
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      return prev.length < MAX_COMPARE ? [...prev, id] : prev
    })
  }

  const compareList = displayList.filter((c) => compareIds.includes(c.id))

  const topMatch =
    !isFallback && displayList[0] && typeof displayList[0].matchScore === 'number'
      ? displayList[0]
      : null
  const restList = topMatch ? displayList.slice(1) : displayList
  const isListLoading = isLoading || (needsFallback && isFallbackLoading)

  return (
    <div className="relative mx-auto w-full max-w-4xl space-y-8 py-6 pb-28 sm:py-8">
      <ClientPageHeader
        title="Người phù hợp với bạn"
        description={
          <>
            Xếp hạng theo chuyên môn, đối tượng phù hợp và điểm phù hợp tổng thể.
            {phqScore != null ? (
              <>
                {' '}
                PHQ-9: <strong className="font-semibold text-slate-900">{phqScore}/27</strong>
                {crisis ? (
                  <span className="font-semibold text-rose-700"> · cờ khủng hoảng</span>
                ) : null}
              </>
            ) : null}
          </>
        }
      />

      {aiRationale || aiMatching.isPending ? (
        <section className="cbt-surface ed-fade p-5 sm:p-6" aria-label="Phân tích của AI">
          <p className="text-sm font-semibold text-brand-700">AI phân tích hồ sơ</p>
          <p className="mt-2 text-lg font-medium leading-snug text-slate-800">
            {aiMatching.isPending ? 'Đang phân tích hồ sơ đánh giá ban đầu của bạn…' : aiRationale}
          </p>
          {aiSpecialties.length > 0 ? (
            <ul className="mt-4 flex flex-wrap gap-2" role="list" aria-label="Chuyên môn gợi ý">
              {aiSpecialties.map((s) => (
                <li
                  key={s}
                  role="listitem"
                  className="rounded-full bg-brand-50 px-3 py-1 text-sm font-medium text-brand-700"
                >
                  {s}
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}

      {isRankedError || isFallbackError ? (
        <Notice
          tone="error"
          title={
            !isFallbackError && isRankedError ? 'Không tải được gợi ý' : 'Không tải được danh sách'
          }
        >
          {isFallbackError
            ? 'Hệ thống chưa tải được danh sách tham vấn viên. Vui lòng thử tải lại.'
            : 'Hệ thống chưa phản hồi danh sách gợi ý. Bạn vẫn có thể xem toàn bộ tham vấn viên hoặc nhờ giám sát viên tư vấn.'}
          {isFallbackError ? (
            <Button
              className="mt-3 block"
              variant="outline"
              size="sm"
              onClick={() => refetchFallback()}
            >
              Thử tải lại danh sách
            </Button>
          ) : null}
        </Notice>
      ) : null}

      <SupervisorChatCard />

      {isListLoading ? (
        <p className="py-10 text-center text-sm text-slate-500" role="status">
          Đang tải…
        </p>
      ) : displayList.length === 0 ? (
        <section className="cbt-surface px-6 py-12 text-center">
          <p className="text-lg font-semibold text-slate-800">
            Hiện chưa có tham vấn viên nào trên hệ thống.
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
            Vui lòng quay lại sau. Nếu bạn cần hỗ trợ gấp, hãy xem mục{' '}
            <Link
              to="/client/crisis-support"
              className="font-semibold text-brand-700 underline underline-offset-2"
            >
              tài nguyên khủng hoảng
            </Link>
            .
          </p>
          <Button
            className="mt-6"
            variant="outline"
            disabled={isFallbackLoading}
            onClick={() => {
              setShowAll(true)
              refetchFallback()
            }}
          >
            {isFallbackLoading ? 'Đang tải danh sách…' : 'Xem tất cả bác sĩ'}
          </Button>
          <div className="mx-auto mt-6 max-w-lg text-left">
            <SupervisorChatCard compact />
          </div>
        </section>
      ) : (
        <>
          {isFallback ? (
            <Notice tone="warning" title="Chưa có gợi ý cá nhân">
              {aiMatching.isPending
                ? 'AI đang phân tích hồ sơ của bạn…'
                : 'Dưới đây là toàn bộ tham vấn viên đang hoạt động. Chúng tôi sẽ tinh chỉnh gợi ý theo hồ sơ của bạn ngay khi phân tích xong.'}
            </Notice>
          ) : null}

          {topMatch ? (
            <TopMatchHero
              counselor={topMatch}
              isComparing={compareIds.includes(topMatch.id)}
              onToggleCompare={() => toggleCompare(topMatch.id)}
            />
          ) : null}

          {restList.length > 0 ? (
            <section aria-label="Danh sách tham vấn viên phù hợp">
              <div className="mb-3 flex items-baseline justify-between px-1">
                <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
                  {topMatch ? 'Những lựa chọn khác' : 'Tham vấn viên'}
                </h2>
                {!showAll && ranked.length > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => setShowAll(true)}>
                    Xem tất cả bác sĩ
                  </Button>
                ) : null}
              </div>
              {/* `role="list"`: Tailwind v4 preflight bỏ list-style nên Safari
                  không còn coi <ol> là danh sách. */}
              <ol
                className="cbt-surface cbt-reveal divide-y divide-slate-900/[0.06] overflow-hidden"
                role="list"
              >
                {restList.map((c) => (
                  <CounselorRow
                    key={c.id}
                    counselor={c}
                    isFallback={isFallback}
                    isComparing={compareIds.includes(c.id)}
                    onToggleCompare={() => toggleCompare(c.id)}
                  />
                ))}
              </ol>
            </section>
          ) : null}
        </>
      )}

      {compareIds.length > 0 ? (
        <div className="ed-fade fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white/90 shadow-xl ring-1 ring-black/10 backdrop-blur-xl">
          <div className="flex items-center gap-3 py-2 pl-5 pr-2">
            <span className="text-sm font-medium tabular-nums text-slate-700">
              Đã chọn {compareIds.length}/{MAX_COMPARE}
            </span>
            <Button
              variant="ghost"
              onClick={() => setCompareIds([])}
              className="h-auto p-0 text-sm font-normal text-slate-500 hover:text-slate-900 hover:bg-transparent"
            >
              Xoá hết
            </Button>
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
      ) : null}

      {showCompare && compareList.length > 1 ? (
        <CompareSheet counselors={compareList} onClose={() => setShowCompare(false)} />
      ) : null}
    </div>
  )
}
