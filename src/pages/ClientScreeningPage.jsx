import { useMemo, useState } from 'react'
import { Activity, Brain, TrendingDown, TrendingUp } from 'lucide-react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  SectionHeading,
} from '@/components/ui'
import {
  useGad7History,
  usePhq9History,
  useScoreGad7,
  useScorePhq9,
} from '@/features/clinical/data/useClinical'
import { GAD7_OPTIONS, GAD7_QUESTIONS, gad7SeverityFromScore } from '@/features/gad7/domain/questions'
import { PHQ9_OPTIONS, PHQ9_QUESTIONS, phq9SeverityFromScore } from '@/features/phq9/domain/scoring'

/**
 * @file ClientScreeningPage — màn hình sàng lọc lâm sàng của bệnh nhân.
 *
 * Gồm 3 phần:
 *  1. Lịch sử PHQ-9 + GAD-7 (đọc từ BE, không phải bộ nhớ của tab)
 *  2. Làm GAD-7 ngay tại trang (PHQ-9 nằm trong luồng intake 5 bước)
 *  3. Biểu đồ tiến triển PHQ-9
 *
 * Vì sao có màn này: PHQ-9 chỉ hỏi 1 lần trong intake nhưng điểm sàng lọc cần
 * đo lại định kỳ để thấy tiến triển. Trước đây không có chỗ nào đọc lại —
 * dữ liệu cũ không tồn tại nên không có cái gì để so sánh.
 */
export function ClientScreeningPage() {
  const push = useToastStore((s) => s.push)
  const { data: phqData } = usePhq9History()
  const { data: gadData } = useGad7History()
  const scoreGad7Mutation = useScoreGad7()
  const scorePhq9Mutation = useScorePhq9()

  const phqHistory = useMemo(() => phqData?.phq9 || [], [phqData])
  const gadHistory = useMemo(() => gadData?.gad7 || [], [gadData])
  const latestPhq = phqHistory[0]
  const latestGad = gadHistory[0]

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Đánh giá lâm sàng</h6>
        <h4>Sàng lọc <em>PHQ-9 &amp; GAD-7</em></h4>
        <p>Kết quả được lưu vào hồ sơ để tham vấn viên theo dõi diễn biến của bạn.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <ScoreCard
          title="PHQ-9 (trầm cảm)"
          score={latestPhq?.score}
          max={27}
          assessedAt={latestPhq?.assessedAt}
          severity={latestPhq ? phq9SeverityFromScore(latestPhq.score) : null}
          crisis={latestPhq?.crisis}
        />
        <ScoreCard
          title="GAD-7 (lo âu)"
          score={latestGad?.score}
          max={21}
          assessedAt={latestGad?.assessedAt}
          severity={latestGad ? gad7SeverityFromScore(latestGad.score) : null}
        />
      </div>

      {phqHistory.length >= 2 && <Phq9Trend history={phqHistory} />}

      <Gad7Form
        onSubmit={async (answers) => {
          try {
            const result = await scoreGad7Mutation.mutateAsync({ answers })
            push('success', `GAD-7: ${result.score}/21 — ${result.severity?.label || ''}`)
          } catch (err) {
            push('error', err?.message || 'Không lưu được kết quả GAD-7.')
          }
        }}
        isPending={scoreGad7Mutation.isPending}
        onSavePhq9={async (answers) => {
          try {
            const result = await scorePhq9Mutation.mutateAsync({ answers })
            push('success', `PHQ-9: ${result.score}/27 — ${result.severity?.label || ''}`)
            if (result.crisis) {
              push('error', 'Câu 9 cho thấy ý nghĩ tự hại. Hãy liên hệ đường dây 115/111.')
            }
          } catch (err) {
            push('error', err?.message || 'Không lưu được kết quả PHQ-9.')
          }
        }}
        isPendingPhq9={scorePhq9Mutation.isPending}
      />
    </div>
  )
}

/**
 * Thẻ điểm 1 thang đo.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {number} [props.score]
 * @param {number} props.max
 * @param {string} [props.assessedAt]
 * @param {{label: string, color: string, description: string}|null} [props.severity]
 * @param {boolean} [props.crisis]
 */
function ScoreCard({ title, score, max, assessedAt, severity, crisis }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{title}</h3>
          {score == null ? (
            <Badge variant="info">Chưa có</Badge>
          ) : (
            <Badge variant={crisis ? 'danger' : 'brand'}>
              {score}/{max}
            </Badge>
          )}
        </div>
        {score == null ? (
          <p className="text-sm text-[var(--color-muted)]">
            Chưa đánh giá. Làm bài bên dưới để lưu kết quả đầu tiên.
          </p>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-3 rounded-full"
                style={{ backgroundColor: severity?.color }}
              />
              <span className="text-sm font-medium">{severity?.label}</span>
            </div>
            <p className="text-xs text-[var(--color-muted)]">{severity?.description}</p>
            {assessedAt && (
              <p className="text-xs text-[var(--color-muted)]">
                Đánh giá lúc {new Date(assessedAt).toLocaleString('vi-VN')}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}

/**
 * Biểu đồ tiến triển PHQ-9 bằng thanh ngang, không cần thư viện.
 *
 * @param {{ history: object[] }} props
 */
function Phq9Trend({ history }) {
  // BE trả mới nhất trước; đảo để vẽ từ cũ → mới (trục thời gian đọc tự nhiên).
  const rows = [...history].reverse()
  return (
    <Card>
      <CardContent className="space-y-3 p-6">
        <SectionHeading eyebrow="Tiến triển" title="PHQ-9 theo thời gian" />
        <div className="space-y-2">
          {rows.map((row, i) => {
            const sev = phq9SeverityFromScore(row.score)
            const prev = i > 0 ? phqHistoryDelta(rows[i - 1].score, row.score) : 0
            return (
              <div key={row.id || i} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-xs text-[var(--color-muted)]">
                  {row.assessedAt ? new Date(row.assessedAt).toLocaleDateString('vi-VN') : '—'}
                </span>
                <div className="h-4 flex-1 overflow-hidden rounded-full bg-brand-50">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${(row.score / 27) * 100}%`, backgroundColor: sev.color }}
                  />
                </div>
                <span className="w-10 shrink-0 text-right text-xs font-semibold">
                  {row.score}/27
                </span>
                {i > 0 &&
                  (prev < 0 ? (
                    <TrendingDown className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : prev > 0 ? (
                    <TrendingUp className="h-3.5 w-3.5 shrink-0 text-orange-500" />
                  ) : null)}
              </div>
            )
          })}
        </div>
        <p className="text-xs text-[var(--color-muted)]">
          Điểm giảm là tốt. Cột màu ứng với mức độ hiện tại của từng lần đánh giá.
        </p>
      </CardContent>
    </Card>
  )
}

/** Chênh lệch điểm so với lần trước. Âm = giảm = tiến triển. */
function phqHistoryDelta(prev, cur) {
  return Number(cur) - Number(prev)
}

/**
 * Form làm GAD-7 (và PHQ-9 tuỳ chọn) tại trang.
 *
 * Hai bảng hỏi dùng chung component vì cùng thang 0-3 và cùng cấu trúc — tách
 * 2 file gần như giống hệt nhau chỉ khác mảng câu hỏi.
 */
function Gad7Form({ onSubmit, isPending, onSavePhq9, isPendingPhq9 }) {
  const [active, setActive] = useState('gad7')
  const [gad7Answers, setGad7Answers] = useState({})
  const [phq9Answers, setPhq9Answers] = useState({})

  const questions = active === 'gad7' ? GAD7_QUESTIONS : PHQ9_QUESTIONS
  const options = active === 'gad7' ? GAD7_OPTIONS : PHQ9_OPTIONS
  const answers = active === 'gad7' ? gad7Answers : phq9Answers
  const setAnswer = (qid, val) => {
    const setter = active === 'gad7' ? setGad7Answers : setPhq9Answers
    setter((prev) => ({ ...prev, [qid]: val }))
  }

  const complete = questions.every((q) => answers[q.id] !== undefined)
  const progress = Math.round((Object.keys(answers).length / questions.length) * 100)

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            eyebrow="Đánh giá mới"
            title={active === 'gad7' ? 'GAD-7 — Lo âu' : 'PHQ-9 — Trầm cảm'}
            description="Trong 2 tuần qua, bạn gặp tình trạng này với tần suất nào?"
          />
          <div className="flex gap-2">
            <Button
              variant={active === 'gad7' ? 'brand' : 'outline'}
              size="sm"
              onClick={() => setActive('gad7')}
            >
              <Brain className="h-3.5 w-3.5" /> GAD-7
            </Button>
            <Button
              variant={active === 'phq9' ? 'brand' : 'outline'}
              size="sm"
              onClick={() => setActive('phq9')}
            >
              <Activity className="h-3.5 w-3.5" /> PHQ-9
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--color-border)] p-3">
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

        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-lg border border-[var(--color-border)] p-4">
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                  {idx + 1}
                </span>
                <div className="flex-1">
                  <div className="text-sm font-medium leading-relaxed">{q.text}</div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {options.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={answers[q.id] === opt.value}
                        onClick={() => setAnswer(q.id, opt.value)}
                        className={`cbt-filter-pill ${answers[q.id] === opt.value ? 'active' : ''}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <Alert variant="info">
          <div className="text-xs">
            Kết quả được gửi lên máy chủ và ghi vào hồ sơ của bạn — tham vấn viên
            sẽ thấy điểm này ở lần đánh giá tiếp theo.
          </div>
        </Alert>

        <Button
          variant="brand"
          size="lg"
          disabled={!complete || isPending || isPendingPhq9}
          onClick={() => (active === 'gad7' ? onSubmit(gad7Answers) : onSavePhq9(phq9Answers))}
        >
          {isPending || isPendingPhq9
            ? 'Đang lưu…'
            : active === 'gad7'
              ? 'Nộp GAD-7'
              : 'Nộp PHQ-9'}
        </Button>
      </CardContent>
    </Card>
  )
}
