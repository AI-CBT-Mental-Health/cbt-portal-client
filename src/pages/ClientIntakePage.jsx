import { useState } from 'react'
import { RotateCcw, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  DecorativeBlob,
  SectionHeading,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { scorePhq9, PHQ9_QUESTIONS, PHQ9_OPTIONS } from '@/features/phq9/domain/scoring'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file ClientIntakePage — PHQ-9 form với design soul.
 */
export function ClientIntakePage() {
  const push = useToastStore((s) => s.push)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)

  const setAnswer = (qid, val) => setAnswers((a) => ({ ...a, [qid]: val }))
  const allAnswered = PHQ9_QUESTIONS.every((q) => answers[q.id] !== undefined)
  const progress = Math.round((Object.keys(answers).length / PHQ9_QUESTIONS.length) * 100)

  const submit = () => {
    const r = scorePhq9(answers)
    setResult(r)
    push(r.crisis ? 'error' : 'success', r.crisis ? 'Phát hiện dấu hiệu khủng hoảng. Vui lòng liên hệ hỗ trợ.' : 'Đánh giá hoàn tất')
  }

  if (result) {
    return (
      <div className="space-y-6">
        <div className="cbt-section-heading" data-divider="true">
          <h6>Kết quả</h6>
          <h4>Đánh giá <em>PHQ-9</em> của bạn</h4>
        </div>

        <Card variant="gradient-border">
          <div className="h-1.5 rounded-t-[var(--radius-card)] bg-eduwell" />
          <CardContent className="space-y-5 p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-[var(--color-muted)]">Điểm PHQ-9</div>
                <div
                  className="text-5xl font-black"
                  style={{ color: severityColor(result.severity.level) }}
                >
                  {result.score}<span className="text-lg font-medium text-[var(--color-muted)]">/27</span>
                </div>
                <Badge variant="info" className="mt-2">{result.severity.label}</Badge>
              </div>
              <div className="rounded-2xl bg-brand-50 p-3">
                <CheckCircle2 className="h-8 w-8 text-brand-600" />
              </div>
            </div>
            <p className="leading-relaxed text-[var(--color-muted)]">{result.severity.description}</p>
            {result.crisis && (
              <Alert variant="crisis">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <div>
                    <strong>Phát hiện dấu hiệu khủng hoảng.</strong> Vui lòng liên hệ đường dây khẩn cấp hoặc tham vấn viên ngay.
                  </div>
                </div>
              </Alert>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <SectionHeading eyebrow="Gợi ý" title="Khuyến nghị cho bạn" />
            <ul className="mt-4 space-y-2">
              {result.recommendations.map((r, i) => (
                <li
                  key={i}
                  className="flex items-start gap-2 rounded-lg border border-[var(--color-border)] p-3"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs text-brand-700">
                    {i + 1}
                  </span>
                  <span className="text-sm">{r}</span>
                </li>
              ))}
            </ul>
            <Button
              variant="outline"
              className="mt-6"
              onClick={() => { setResult(null); setAnswers({}) }}
            >
              <RotateCcw className="h-4 w-4" /> Làm lại
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Sàng lọc</h6>
        <h4>Đánh giá <em>PHQ-9</em></h4>
        <p>Trong 2 tuần qua, bạn thường xuyên gặp phải các vấn đề sau đến mức nào?</p>
      </div>

      {/* Progress bar */}
      <div className="sticky top-20 z-10 rounded-[var(--radius-card)] border border-[var(--color-border)] bg-white/95 p-3 backdrop-blur-md">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-[var(--color-muted)]">Tiến độ</span>
          <span className="font-bold text-brand-600">{progress}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-brand-50">
          <div
            className="h-full rounded-full bg-eduwell transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="cbt-stagger space-y-4">
        {PHQ9_QUESTIONS.map((q, idx) => (
          <Card key={q.id} className="border-[var(--color-border)]">
            <CardContent className="p-5">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium leading-relaxed">{q.text}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {PHQ9_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setAnswer(q.id, opt.value)}
                        className={`cbt-filter-pill ${answers[q.id] === opt.value ? 'active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="flex justify-end">
        <Button variant="brand" size="lg" disabled={!allAnswered} onClick={submit}>
          <Sparkles className="h-4 w-4" /> Xem kết quả
        </Button>
      </div>
    </div>
  )
}
