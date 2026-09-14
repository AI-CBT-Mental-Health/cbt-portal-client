/**
 * Trang intake cho việc matching với therapist.
 *
 * Gồm 2 bước:
 * 1. DemographicsForm - Thông tin nhân khẩu học
 * 2. Phq9Questionnaire - Bài khảo sát PHQ-9
 *
 * Sau khi hoàn thành, submit lên BE và navigate đến recommendations.
 *
 * @page
 */
import { BrainCircuit, Heart } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useSubmitIntakeMutation } from '../../data/matchingQueries'
import { DemographicsForm } from '../components/DemographicsForm'
import { Phq9Questionnaire } from '../components/Phq9Questionnaire'

import { toast } from '@/app/providers/toastStore'
import { Card, CardContent } from '@/components/ui/card'

const STEPS = ['demographics', 'phq9']

export default function MatchingIntakePage() {
  const navigate = useNavigate()
  const submitIntake = useSubmitIntakeMutation()

  // Current step (0 = demographics, 1 = phq9)
  const [step, setStep] = useState(0)

  // Store demographics data when user completes step 1
  const [demographicsData, setDemographicsData] = useState(null)

  const isLastStep = step === STEPS.length - 1

  // Handle next from DemographicsForm
  const handleDemographicsNext = (data) => {
    setDemographicsData(data)
    setStep(1)
  }

  // Handle submit from Phq9Questionnaire
  const handlePhq9Submit = (data) => {
    const fullIntakeData = {
      demographics: demographicsData,
      phq9Answers: data.phq9Answers,
      preferredGender: 'any', // Default, có thể mở rộng sau
    }

    // Store demographics for recommendations page
    sessionStorage.setItem('matching_demographics', JSON.stringify(demographicsData))

    submitIntake.mutate(fullIntakeData)
  }

  // Handle back from Phq9Questionnaire
  const handleBack = () => {
    setStep(0)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <BrainCircuit className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold">Ghép cặp với Therapist</h1>
        <p className="mt-2 text-muted-foreground">
          Chúng tôi sẽ sử dụng thông tin của bạn để gợi ý những therapist phù hợp nhất
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2">
        {STEPS.map((stepName, idx) => (
          <div key={stepName} className="flex items-center">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium transition-colors ${
                idx < step
                  ? 'bg-primary text-primary-foreground'
                  : idx === step
                    ? 'bg-primary text-primary-foreground ring-4 ring-primary/20'
                    : 'bg-muted text-muted-foreground'
              }`}
            >
              {idx < step ? '✓' : idx + 1}
            </div>
            <span
              className={`ml-2 text-sm ${
                idx === step ? 'font-medium text-foreground' : 'text-muted-foreground'
              }`}
            >
              {stepName === 'demographics' ? 'Thông tin cá nhân' : 'Khảo sát PHQ-9'}
            </span>
            {idx < STEPS.length - 1 && <div className="mx-3 h-px w-8 bg-border" />}
          </div>
        ))}
      </div>

      {/* Form step */}
      <Card>
        <CardContent className="p-0">
          {step === 0 && (
            <DemographicsForm defaultValues={demographicsData} onNext={handleDemographicsNext} />
          )}

          {step === 1 && <Phq9Questionnaire onBack={handleBack} onSubmit={handlePhq9Submit} />}
        </CardContent>
      </Card>

      {/* Privacy notice */}
      <div className="flex items-start gap-3 rounded-lg border bg-muted/50 p-4 text-sm text-muted-foreground">
        <Heart className="h-5 w-5 shrink-0 text-pink-500" />
        <p>
          Thông tin của bạn được bảo mật hoàn toàn và chỉ dùng để ghép cặp với therapist phù hợp.
          Chúng tôi không chia sẻ dữ liệu cá nhân với bên thứ ba.
        </p>
      </div>

      {/* Loading state overlay */}
      {submitIntake.isPending && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm">
          <div className="text-center">
            <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
            <p className="mt-4 font-medium">Đang xử lý thông tin...</p>
            <p className="text-sm text-muted-foreground">Vui lòng chờ trong giây lát</p>
          </div>
        </div>
      )}
    </div>
  )
}
