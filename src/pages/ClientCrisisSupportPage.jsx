import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { notify } from '@/components/ui/notify'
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
 * @file ClientCrisisSupportPage - hỗ trợ khẩn cấp cho bệnh nhân. Ba bước:
 * hotlines, Stanley-Brown safety plan, xác nhận.
 *
 * Hotlines và kế hoạch đều nằm ở BE (`GET /crisis/hotlines`,
 * `GET/POST /crisis/safety-plan*`): số điện thoại cứu người phải sửa được ở
 * production, và tham vấn viên phải xem được kế hoạch bệnh nhân đã viết.
 */
export function ClientCrisisSupportPage() {
  const navigate = useNavigate()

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
      notify.error(`Cần hoàn thiện: ${validation.missingSteps.join(', ')}`)
      return
    }
    try {
      await savePlanMutation.mutateAsync({ plan, planId })
      notify.success('Đã lưu Safety Plan!')
      setStep(3)
    } catch (err) {
      notify.error(err?.message || 'Không lưu được Safety Plan. Vui lòng thử lại.')
    }
  }

  const finish = () => {
    if (confirmSafe) navigate('/client/dashboard')
    else notify.error('Vui lòng xác nhận bạn đã nhận hỗ trợ')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pb-6">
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
