import { AlertTriangle, Siren } from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { useSaveSafetyPlan, useSafetyPlan } from '@/features/clinical/data/useClinical'
import { useCrisisResources } from '@/features/crisis/data/useCrisisResources'
import {
  buildSafetyPlan,
  calculateSafetyPlanCompletion,
  toHotlineCard,
  validateSafetyPlan,
} from '@/features/crisis/domain/safetyPlan'
import { HotlineStep } from '@/features/crisis/ui/HotlineStep'
import { SafetyPlanDone } from '@/features/crisis/ui/SafetyPlanDone'
import { SafetyPlanEditor } from '@/features/crisis/ui/SafetyPlanEditor'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

const EMPTY_PLAN = {
  clientId: 'current',
  warningSigns: [],
  internalCoping: [],
  socialDistractions: [],
  supportContacts: [],
  professionalContacts: [],
  lethalMeans: [],
  reasonsToLive: [],
  location: '',
  emergencyContact: '',
}

/**
 * @file ClientCrisisSupportPage - destination of the PHQ-9 hard block
 * (item 9 > 0 or score >= 15). Three steps: hotlines, Stanley-Brown safety
 * plan, confirmation.
 *
 * Hotlines and the plan both live on the BE (`GET /crisis/hotlines`,
 * `GET/POST /crisis/safety-plan*`): a life-saving phone number must be
 * editable in production, and counselors must be able to see the plan their
 * client wrote.
 */
export function ClientCrisisSupportPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const push = useToastStore((s) => s.push)

  const phqResult = location.state?.phqResult

  const { data: hotlinesData, isLoading: hotlinesLoading } = useCrisisResources()
  const { data: savedPlanData } = useSafetyPlan()
  const savePlanMutation = useSaveSafetyPlan()

  const [step, setStep] = useState(1)
  // Start from the saved plan so a returning client does not redo all six parts.
  const [plan, setPlan] = useState(() => buildSafetyPlan(savedPlanData?.plan || EMPTY_PLAN))
  const [confirmSafe, setConfirmSafe] = useState(false)

  // `toHotlineCard` maps the BE entity (`available24h: boolean`) to the UI shape.
  const hotlines = (hotlinesData?.hotlines || []).map(toHotlineCard)
  const planId = savedPlanData?.plan?.id
  const completion = calculateSafetyPlanCompletion(plan)

  const updatePlan = (patch) => setPlan((p) => ({ ...p, ...patch }))

  const addItem = (key, value) => {
    if (!value?.trim()) return
    setPlan((p) => ({ ...p, [key]: [...(p[key] || []), value.trim()] }))
  }

  const removeItem = (key, idx) => {
    setPlan((p) => ({ ...p, [key]: p[key].filter((_, i) => i !== idx) }))
  }

  const savePlan = async () => {
    const validation = validateSafetyPlan(plan)
    if (!validation.valid) {
      push('error', `Cần hoàn thiện: ${validation.missingSteps.join(', ')}`)
      return
    }
    try {
      await savePlanMutation.mutateAsync({ plan, planId })
      push('success', 'Đã lưu Safety Plan!')
      setStep(3)
    } catch (err) {
      push('error', err?.message || 'Không lưu được Safety Plan. Vui lòng thử lại.')
    }
  }

  const finish = () => {
    if (confirmSafe) navigate('/client/dashboard')
    else push('error', 'Vui lòng xác nhận bạn đã nhận hỗ trợ')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pb-6">
      {phqResult?.crisis && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-rose-50 px-5 py-4 text-rose-900"
        >
          <Siren className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="text-[15px] leading-relaxed">
            <p className="text-[17px] font-semibold">Phát hiện ý nghĩ tự hại.</p>
            {phqResult.severity?.description ? <p>{phqResult.severity.description}</p> : null}
            <p className="mt-2">
              Hãy <strong>gọi 115</strong> hoặc liên hệ người thân ngay lúc này. Brief CBT không phù
              hợp trong tình huống này.
            </p>
          </div>
        </div>
      )}

      {phqResult?.score >= 15 && !phqResult.crisis && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-2xl bg-amber-50 px-5 py-4 text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
          <div className="text-[15px] leading-relaxed">
            <p className="text-[17px] font-semibold">Mức độ nghiêm trọng ({phqResult.score}/27).</p>
            {phqResult.severity?.description ? <p>{phqResult.severity.description}</p> : null}
            <p className="mt-2">
              Chúng tôi khuyến nghị bạn liên hệ chuyên gia y tế trước khi tiếp tục.
            </p>
          </div>
        </div>
      )}

      <ClientPageHeader
        title="Bạn không một mình"
        description="Các đường dây dưới đây hoạt động 24/7, miễn phí và bảo mật."
      />

      {step === 1 && (
        <HotlineStep
          hotlines={hotlines}
          isLoading={hotlinesLoading}
          plan={plan}
          onPlanChange={updatePlan}
          onContinue={() => setStep(2)}
        />
      )}
      {step === 2 && (
        <SafetyPlanEditor
          plan={plan}
          completion={completion}
          isSaving={savePlanMutation.isPending}
          onAdd={addItem}
          onRemove={removeItem}
          onBack={() => setStep(1)}
          onSave={savePlan}
        />
      )}
      {step === 3 && (
        <SafetyPlanDone
          confirmSafe={confirmSafe}
          onConfirmChange={setConfirmSafe}
          onContinue={finish}
        />
      )}
    </div>
  )
}
