import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { notify } from '@/components/ui/notify'
import { useMyIntake, useSubmitIntake } from '@/features/intake/data/useIntake'
import {
  buildSubmitPayload,
  canSubmit,
  createInitialIntake,
  hasImmediateDanger,
  isUrgentRisk,
} from '@/features/intake/domain/intakeFlow'
import { ConsentStep } from '@/features/intake/ui/ConsentStep'
import { FormulationDraft } from '@/features/intake/ui/FormulationDraft'
import { StoryStep } from '@/features/intake/ui/StoryStep'
import { UrgentHelpNotice } from '@/features/intake/ui/UrgentHelpNotice'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

/**
 * @file ClientIntakePage — biểu mẫu đánh giá ban đầu một bước (Narrative → 5P).
 *
 * Một trang duy nhất gồm: ba điều cần biết + đồng ý, câu chuyện tự do, và câu
 * hỏi an toàn tức thì. Không có bảng hỏi thang đo, không có bước mục tiêu
 * hay khả năng: server đọc câu chuyện, sinh bản nháp 5P và tự suy ra chuyên
 * môn cần thiết.
 *
 * Rủi ro: mức rủi ro và nguy hiểm tức thì KHÔNG chặn chăm sóc. Người dùng vẫn
 * hoàn tất đánh giá, vẫn xem bản nháp, vẫn tới trang tham vấn viên — chỉ kèm
 * thêm cảnh báo hỗ trợ khẩn cấp.
 */
export function ClientIntakePage() {
  const navigate = useNavigate()
  const submitIntakeMutation = useSubmitIntake()
  const savedIntakeQuery = useMyIntake()
  const [editing, setEditing] = useState(false)
  const topRef = useRef(null)
  const draftHeadingRef = useRef(null)
  /** Chống double-submit — ref, không phải state, để chặn ngay lập tức. */
  const submittingRef = useRef(false)
  const [data, setData] = useState(createInitialIntake)
  /** `null` = chưa nộp; object = bản nháp 5P từ server (có thể rỗng). */
  const [localDraft, setDraft] = useState(null)
  /** Đã nộp thành công → chuyển sang màn hình bản nháp. */
  const [submitted, setSubmitted] = useState(false)
  const savedIntake = savedIntakeQuery.data?.intake
  const viewingSaved = !submitted && !editing && Boolean(savedIntake?.completedAt)
  const showingDraft = submitted || viewingSaved
  const draft = submitted ? localDraft : viewingSaved ? savedIntake.formulation : null

  useEffect(() => {
    // `scrollIntoView` không tồn tại trong môi trường test (jsdom).
    topRef.current?.scrollIntoView?.({ block: 'start' })
  }, [showingDraft])

  // Chuyển sang màn hình bản nháp: wizard bị tháo khỏi DOM nên focus rơi về
  // <body> — người dùng bàn phím sẽ phải Tab lại từ đầu trang, và trình đọc
  // màn hình không thông báo gì về màn hình mới. Đưa focus về tiêu đề.
  useEffect(() => {
    if (!showingDraft) return
    draftHeadingRef.current?.focus()
  }, [showingDraft])

  const updateData = (patch) => setData((d) => ({ ...d, ...patch }))

  const isBusy = submitIntakeMutation.isPending
  const submittable = canSubmit(data)

  // Nguy hiểm tức thì từ câu trả lời của người dùng (chưa cần server).
  const dangerFromAnswer = hasImmediateDanger(
    null,
    viewingSaved ? savedIntake.safetyAnswer : data.safetyAnswer,
  )
  // Nguy hiểm tức thì do server đánh giá trong bản nháp 5P.
  const dangerFromDraft = hasImmediateDanger(draft)
  const savedUrgent =
    hasImmediateDanger(savedIntake?.formulation, savedIntake?.safetyAnswer) ||
    isUrgentRisk(savedIntake?.formulation)
  const urgent =
    dangerFromAnswer || dangerFromDraft || isUrgentRisk(draft) || (!submitted && savedUrgent)

  const finish = async () => {
    // Chặn double-submit bằng ref, không dựa vào `isPending`: `isPending` chỉ
    // đổi sau re-render, nên hai lần bấm nhanh sẽ gọi `POST /intake` hai lần
    // (tốn hai lượt gọi AI, và response về sau có thể ghi đè bản nháp đang
    // hiển thị bằng kết quả cũ hơn).
    if (submittingRef.current) return
    submittingRef.current = true
    try {
      const response = await submitIntakeMutation.mutateAsync(buildSubmitPayload(data))
      setDraft(response?.intake?.formulation ?? null)
      setSubmitted(true)
    } catch (err) {
      notify.error(err?.message || 'Không lưu được kết quả đánh giá. Vui lòng thử lại.')
      return
    } finally {
      submittingRef.current = false
    }
    notify.success('Đã hoàn thành đánh giá!')
  }

  const gotoCounselors = () => {
    // KHÔNG truyền narrative/formulation qua router state: server đã lưu đầy
    // đủ, và `location.state` là dữ liệu không tin cậy khi render lại.
    navigate('/client/counselors')
  }

  // Sau khi submit thành công: hiện bản nháp 5P, KHÔNG tự chuyển trang.
  if (!submitted && !editing && savedIntakeQuery.isLoading) {
    return (
      <p role="status" className="py-8">
        Đang tải kết quả đánh giá…
      </p>
    )
  }

  if (!submitted && !editing && !savedIntakeQuery.data && savedIntakeQuery.isError) {
    return (
      <div className="space-y-4 py-8">
        <p role="alert">Không tải được kết quả đánh giá đã lưu. Vui lòng thử lại.</p>
        <Button onClick={() => savedIntakeQuery.refetch()}>Thử lại</Button>
      </div>
    )
  }

  if (showingDraft) {
    return (
      <div
        ref={draftHeadingRef}
        tabIndex={-1}
        data-testid="intake-draft"
        className="mx-auto max-w-2xl scroll-mt-4 space-y-8 pb-6 focus:outline-none"
      >
        <ClientPageHeader
          title={viewingSaved ? 'Kết quả đánh giá đã lưu' : 'Cảm ơn bạn đã kể'}
          description="Dưới đây là bản nháp AI tổng hợp từ câu chuyện của bạn. Bạn có thể quay lại trang Đánh giá ban đầu để xem lại kết quả này."
        />

        {urgent ? <UrgentHelpNotice /> : null}

        <FormulationDraft formulation={draft} />

        <div className="flex flex-wrap gap-3">
          <Button
            variant="brand"
            onClick={gotoCounselors}
            className="min-h-11 rounded-full px-6 text-[17px] font-semibold"
          >
            Xem tham vấn viên được đề xuất
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setEditing(true)
              setSubmitted(false)
              setDraft(null)
              submitIntakeMutation.reset()
            }}
            className="min-h-11 rounded-full px-6 text-[17px] font-semibold text-brand-700 hover:bg-slate-100"
          >
            {viewingSaved ? 'Làm lại đánh giá' : 'Quay lại chỉnh sửa'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-4 space-y-8 pb-6">
      <ClientPageHeader
        title="Một khởi đầu nhỏ cho điều bạn đang mang"
        description="Khoảng năm phút. Câu chuyện của bạn là điều quan trọng nhất ở đây."
      />

      {urgent ? <UrgentHelpNotice /> : null}

      {editing && savedIntake?.completedAt && (
        <div className="space-y-2">
          <p className="text-sm text-slate-600">
            Khi nộp thành công, đánh giá mới sẽ thay thế kết quả đã lưu.
          </p>
          <Button variant="ghost" onClick={() => setEditing(false)}>
            Xem lại kết quả đã lưu
          </Button>
        </div>
      )}

      <div className="space-y-10">
        <ConsentStep
          consent={data.consent}
          onConsentChange={(consent) => updateData({ consent })}
        />
        <StoryStep
          intakeText={data.intakeText}
          onIntakeTextChange={(intakeText) => updateData({ intakeText })}
          safetyAnswer={data.safetyAnswer}
          onSafetyAnswerChange={(safetyAnswer) => updateData({ safetyAnswer })}
        />
      </div>

      <nav
        aria-label="Hoàn tất đánh giá"
        className="sticky bottom-0 -mx-4 border-t border-slate-900/[0.06] bg-white/85 px-4 py-3 backdrop-blur-xl"
      >
        <Button
          variant="brand"
          onClick={finish}
          disabled={!submittable || isBusy}
          className="min-h-11 w-full rounded-full px-6 text-[17px] font-semibold"
        >
          {isBusy ? 'Đang hoàn tất…' : 'Hoàn thành đánh giá'}
        </Button>
      </nav>
    </div>
  )
}
