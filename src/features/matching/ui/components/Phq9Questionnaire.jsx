/**
 * Bộ câu hỏi PHQ-9 (Patient Health Questionnaire-9).
 *
 * Form gồm 9 câu hỏi, mỗi câu có 4 mức độ trả lời.
 * Hiển thị dạng stepper để người dùng tập trung từng câu.
 *
 * @component
 * @param {Object} props
 * @param {Array<{questionId: number, value: number}>} props.defaultAnswers - Giá trị mặc định
 * @param {() => void} props.onBack - Callback quay lại bước trước
 * @param {(data: Object) => void} props.onSubmit - Callback khi submit
 */
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { PHQ9_QUESTIONS } from '../../domain/matching'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const ANSWER_OPTIONS = [
  { value: 0, label: 'Không', shortLabel: '0' },
  { value: 1, label: 'Vài ngày', shortLabel: '1' },
  { value: 2, label: 'Hơn nửa ngày', shortLabel: '2' },
  { value: 3, label: 'Hầu như mỗi ngày', shortLabel: '3' },
]

/**
 * Phq9Questionnaire Component
 */
export function Phq9Questionnaire({ defaultAnswers, onBack, onSubmit }) {
  const [currentStep, setCurrentStep] = useState(0)
  const [answers, setAnswers] = useState(() => {
    if (defaultAnswers?.length === 9) {
      return defaultAnswers
    }
    return PHQ9_QUESTIONS.map((q) => ({ questionId: q.id, value: -1 }))
  })

  const currentQuestion = PHQ9_QUESTIONS[currentStep]
  const currentAnswer = answers.find((a) => a.questionId === currentQuestion.id)
  const isLastQuestion = currentStep === PHQ9_QUESTIONS.length - 1
  const isFirstQuestion = currentStep === 0

  // Tính số câu đã trả lời
  const answeredCount = answers.filter((a) => a.value >= 0).length

  const handleAnswer = (value) => {
    setAnswers((prev) =>
      prev.map((a) => (a.questionId === currentQuestion.id ? { ...a, value } : a)),
    )
  }

  const handleNext = () => {
    if (currentStep < PHQ9_QUESTIONS.length - 1) {
      setCurrentStep((s) => s + 1)
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((s) => s - 1)
    }
  }

  const handleFormSubmit = () => {
    onSubmit({ phq9Answers: answers })
  }

  // Kiểm tra xem có thể submit không (tất cả câu phải được trả lời)
  const canSubmit = answers.every((a) => a.value >= 0)
  const currentAnswered = currentAnswer?.value >= 0

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Khảo sát PHQ-9</CardTitle>
            <CardDescription>
              Trong 2 tuần qua, bạn thường xuyên bị困扰 bởi những vấn đề sau?
            </CardDescription>
          </div>
          <div className="text-sm text-muted-foreground">
            Câu {currentStep + 1} / {PHQ9_QUESTIONS.length}
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${((currentStep + 1) / PHQ9_QUESTIONS.length) * 100}%` }}
          />
        </div>
      </CardHeader>

      <CardContent>
        {/* Question */}
        <div className="mb-8">
          <h3 className="text-lg font-medium leading-relaxed">
            {currentQuestion.id}. {currentQuestion.question}
          </h3>

          {/* Warning for question 9 */}
          {currentQuestion.id === 9 && (
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Nếu bạn đang có ý nghĩ muốn tự hại, vui lòng tìm kiếm sự hỗ trợ ngay lập tức. Gọi
                đường dây hỗ trợ tâm lý: <strong>1800-xxxx</strong>
              </span>
            </div>
          )}
        </div>

        {/* Answer options */}
        <div className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {ANSWER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => handleAnswer(opt.value)}
              className={`flex flex-col items-center gap-1 rounded-lg border-2 p-3 transition-all ${
                currentAnswer?.value === opt.value
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border hover:border-primary/50 hover:bg-muted'
              }`}
            >
              <span className="text-2xl font-bold">{opt.shortLabel}</span>
              <span className="text-xs text-center">{opt.label}</span>
            </button>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Button type="button" variant="outline" onClick={onBack} disabled={isFirstQuestion}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Quay lại
          </Button>

          {isLastQuestion ? (
            <Button onClick={handleFormSubmit} disabled={!canSubmit}>
              Hoàn thành
            </Button>
          ) : (
            <Button onClick={handleNext} disabled={!currentAnswered}>
              Tiếp theo
              <ChevronRight className="h-4 w-4 ml-1" />
            </Button>
          )}
        </div>

        {/* Answered indicator */}
        <div className="mt-6 flex flex-wrap gap-1 justify-center">
          {answers.map((a) => (
            <div
              key={a.questionId}
              className={`h-6 w-6 rounded-full text-xs flex items-center justify-center font-medium ${
                a.value >= 0 ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'
              }`}
            >
              {a.questionId}
            </div>
          ))}
        </div>
        <p className="mt-2 text-center text-xs text-muted-foreground">
          {answeredCount} / {PHQ9_QUESTIONS.length} câu đã trả lời
        </p>
      </CardContent>
    </Card>
  )
}
