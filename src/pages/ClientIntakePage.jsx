import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { useScorePhq9 } from '@/features/clinical/data/useClinical'
import { useSubmitIntake } from '@/features/intake/data/useIntake'
import {
  STEPS,
  TOTAL_STEPS,
  buildIntakeContext,
  buildSubmitPayload,
  canProceed,
  createInitialIntake,
  isCrisisResult,
} from '@/features/intake/domain/intakeFlow'
import { ConsentStep } from '@/features/intake/ui/ConsentStep'
import { GoalsStep } from '@/features/intake/ui/GoalsStep'
import { IntakeProgress } from '@/features/intake/ui/IntakeProgress'
import { Phq9Step } from '@/features/intake/ui/Phq9Step'
import { StoryStep } from '@/features/intake/ui/StoryStep'
import { SuitabilityStep } from '@/features/intake/ui/SuitabilityStep'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

const NAV_BUTTON =
  'inline-flex min-h-11 items-center justify-center rounded-full px-6 text-[17px] font-semibold transition-[transform,opacity] duration-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40'

/**
 * @file ClientIntakePage - 5-step intake wizard with a PHQ-9 hard block.
 *
 * Steps: consent, PHQ-9, story + lifestyle, goals, suitability.
 *
 * Hard block: a saved PHQ-9 result with item 9 > 0 or a score >= 15 redirects
 * to /client/crisis-support. The decision is made from the server response of
 * `POST /clients/:id/phq9/score`, so a crisis record always exists before the
 * user is moved away; scoring on the client alone could be bypassed by editing
 * state and would leave the clinician with no trace.
 */
export function ClientIntakePage() {
  const push = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const scorePhq9Mutation = useScorePhq9()
  const submitIntakeMutation = useSubmitIntake()
  const topRef = useRef(null)
  const [step, setStep] = useState(1)
  const [data, setData] = useState(createInitialIntake)

  useEffect(() => {
    topRef.current?.scrollIntoView({ block: 'start' })
  }, [step])

  const updateData = (patch) => setData((d) => ({ ...d, ...patch }))
  const setAnswer = (id, value) =>
    setData((d) => ({ ...d, phqAnswers: { ...d.phqAnswers, [id]: value } }))

  const isBusy = scorePhq9Mutation.isPending || submitIntakeMutation.isPending
  const proceedable = canProceed(step, data)

  /**
   * Saves the PHQ-9 and decides whether the user may continue. A failed save
   * blocks the step: without a stored score every later recommendation lacks
   * clinical grounding.
   *
   * @returns {Promise<{ok: true, result: object}|{ok: false}>}
   */
  const scorePhq9 = async () => {
    try {
      const result = await scorePhq9Mutation.mutateAsync({ answers: data.phqAnswers })
      if (isCrisisResult(result)) {
        push('error', 'Phát hiện dấu hiệu khủng hoảng. Chuyển sang trang hỗ trợ khẩn cấp.')
        navigate('/client/crisis-support', { state: { phqResult: result, fromIntake: true } })
        return { ok: false }
      }
      return { ok: true, result }
    } catch (err) {
      push('error', err?.message || 'Không lưu được kết quả PHQ-9. Vui lòng thử lại.')
      return { ok: false }
    }
  }

  const next = async () => {
    if (step === 2) {
      const scored = await scorePhq9()
      if (scored.ok) setStep(3)
      return
    }
    setStep((s) => Math.min(s + 1, TOTAL_STEPS))
  }

  const prev = () => setStep((s) => Math.max(s - 1, 1))

  const finish = async () => {
    const scored = await scorePhq9()
    if (!scored.ok) return

    // The `client_intakes` row is what the matcher and the supervisor read, so
    // it must be saved before leaving; otherwise /client/counselors would show
    // generic suggestions.
    try {
      await submitIntakeMutation.mutateAsync(buildSubmitPayload(data))
    } catch (err) {
      push('error', err?.message || 'Không lưu được kết quả đánh giá. Vui lòng thử lại.')
      return
    }

    const intakeContext = buildIntakeContext(data, scored.result)
    // Display cache only: a reload reads `/intake` from the database.
    try {
      sessionStorage.setItem('cbt-intake-context', JSON.stringify(intakeContext))
    } catch {
      // Storage may be full or blocked; the saved data is unaffected.
    }
    push('success', 'Hoàn thành đánh giá!')
    navigate('/client/counselors', { state: intakeContext })
  }

  return (
    <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-4 space-y-8 pb-6">
      <ClientPageHeader
        title="Một khởi đầu nhỏ cho điều bạn đang mang"
        description="Năm phần, khoảng năm phút. Mỗi câu trả lời giúp hệ thống tìm người đồng hành phù hợp với bạn."
      />

      <IntakeProgress step={step} steps={STEPS} />

      <div key={step} className="ed-rise">
        {step === 1 && (
          <ConsentStep
            consent={data.consent}
            onConsentChange={(consent) => updateData({ consent })}
            onBegin={next}
          />
        )}
        {step === 2 && <Phq9Step answers={data.phqAnswers} onAnswer={setAnswer} />}
        {step === 3 && (
          <StoryStep
            intakeText={data.intakeText}
            lifestyle={data.lifestyle}
            onIntakeTextChange={(intakeText) => updateData({ intakeText })}
            onLifestyleChange={(lifestyle) => updateData({ lifestyle })}
          />
        )}
        {step === 4 && <GoalsStep goals={data.goals} onChange={(goals) => updateData({ goals })} />}
        {step === 5 && (
          <SuitabilityStep
            suitability={data.suitability}
            onChange={(suitability) => updateData({ suitability })}
          />
        )}
      </div>

      {step !== 1 && (
        <nav
          aria-label="Điều hướng các phần"
          className="sticky bottom-0 -mx-4 flex items-center justify-between gap-3 border-t border-slate-900/[0.06] bg-white/85 px-4 py-3 backdrop-blur-xl"
        >
          <button
            type="button"
            onClick={prev}
            disabled={isBusy}
            className={`${NAV_BUTTON} text-brand-700 active:bg-slate-100`}
          >
            Quay lại
          </button>

          {step < TOTAL_STEPS ? (
            <button
              type="button"
              onClick={next}
              disabled={!proceedable || isBusy}
              className={`${NAV_BUTTON} bg-brand-600 text-white`}
            >
              {scorePhq9Mutation.isPending
                ? 'Đang lưu…'
                : proceedable
                  ? 'Tiếp tục'
                  : 'Hoàn thành phần này'}
            </button>
          ) : (
            <button
              type="button"
              onClick={finish}
              disabled={!proceedable || isBusy}
              className={`${NAV_BUTTON} bg-brand-600 text-white`}
            >
              {isBusy ? 'Đang hoàn tất…' : 'Hoàn thành & gặp tham vấn viên'}
            </button>
          )}
        </nav>
      )}
    </div>
  )
}
