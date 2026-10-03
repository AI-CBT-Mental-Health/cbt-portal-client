import { useState } from 'react'

import { Alert, Badge, Button, Card, CardContent } from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { scorePhq9, PHQ9_QUESTIONS, PHQ9_OPTIONS } from '@/features/phq9/domain/scoring'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file ClientIntakePage — PHQ-9 form (9 câu hỏi).
 */
export function ClientIntakePage() {
  const push = useToastStore((s) => s.push)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  const setAnswer = (qid, val) => setAnswers((a) => ({ ...a, [qid]: val }))
  const allAnswered = PHQ9_QUESTIONS.every((q) => answers[q.id] !== undefined)

  const submit = () => {
    const r = scorePhq9(answers)
    setResult(r)
    push(r.crisis ? 'error' : 'success', r.crisis ? 'Phát hiện dấu hiệu khủng hoảng. Vui lòng liên hệ hỗ trợ.' : 'Đánh giá hoàn tất')
  }

  if (result) {
    return (
      <Card>
        <CardContent className="space-y-4 p-6">
          <h2 className="text-2xl font-bold">Kết quả PHQ-9</h2>
          <div className="text-4xl font-bold" style={{ color: severityColor(result.severity.level) }}>
            {result.score}/27
          </div>
          <Badge variant="info">{result.severity.label}</Badge>
          <p className="text-[var(--color-muted)]">{result.severity.description}</p>
          {result.crisis && (
            <Alert variant="error">
              <strong>Phát hiện dấu hiệu khủng hoảng.</strong> Vui lòng liên hệ đường dây khẩn cấp hoặc tham vấn viên ngay.
            </Alert>
          )}
          <div>
            <h3 className="font-semibold">Khuyến nghị cho bạn:</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {result.recommendations.map((r, i) => (
                <li key={i}>• {r}</li>
              ))}
            </ul>
          </div>
          <Button variant="outline" onClick={() => { setResult(null); setAnswers({}) }}>
            Làm lại
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h1 className="text-2xl font-bold">Đánh giá PHQ-9</h1>
        <p className="mt-1 text-[var(--color-muted)]">
          Trong 2 tuần qua, bạn thường xuyên gặp phải các vấn đề sau đến mức nào?
        </p>
        <div className="mt-6 space-y-6">
          {PHQ9_QUESTIONS.map((q, idx) => (
            <div key={q.id} className="rounded-lg border border-[var(--color-border)] p-4">
              <div className="text-sm font-medium">
                {idx + 1}. {q.text}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {PHQ9_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setAnswer(q.id, opt.value)}
                    className={
                      'rounded-md border px-3 py-2 text-sm transition-colors ' +
                      (answers[q.id] === opt.value
                        ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
                        : 'border-[var(--color-border)] hover:bg-[var(--color-surface-2)]')
                    }
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="mt-6 flex justify-end">
          <Button variant="brand" disabled={!allAnswered} onClick={submit}>
            Xem kết quả
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}