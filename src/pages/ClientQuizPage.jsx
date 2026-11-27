import { Brain, Check, ChevronRight, RefreshCw, Sparkles, Target, X } from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui'
import {
  generateQuiz,
  getQuestionCategories,
  scoreQuiz,
  quizFeedback,
} from '@/features/quiz/domain/aiQuizGen'
import { cn } from '@/lib/utils'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'

const MODES = [
  { id: 'random', label: 'Ngẫu nhiên', icon: Sparkles, desc: '5 câu từ tất cả chủ đề' },
  { id: 'category', label: 'Theo chủ đề', icon: Target, desc: '5 câu tập trung' },
  { id: 'handouts', label: 'Theo bài tập đã làm', icon: Brain, desc: 'Từ handout của bạn' },
]

function ModePicker({ mode, onChange }) {
  return (
    <div role="radiogroup" aria-label="Chế độ quiz" className="grid gap-3 sm:grid-cols-3">
      {MODES.map((m) => {
        const Icon = m.icon
        const selected = mode === m.id
        return (
          <Button
            key={m.id}
            variant="ghost"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m.id)}
            className={cn(
              'h-auto w-full justify-start rounded-3xl p-5 text-left font-normal hover:bg-transparent active:scale-[0.98]',
              selected ? 'bg-brand-50 ring-2 ring-brand-600' : 'bg-slate-50 ring-1 ring-black/5',
            )}
          >
            <span className="w-full">
              <Icon className="h-6 w-6 text-brand-600" aria-hidden="true" />
              <h3 className="mt-3 text-[17px] font-semibold text-slate-900">{m.label}</h3>
              <p className="mt-0.5 text-sm text-slate-600">{m.desc}</p>
            </span>
          </Button>
        )
      })}
    </div>
  )
}

function QuestionCard({ question, index, answer, onAnswer }) {
  return (
    <li role="listitem" className="cbt-surface cbt-reveal p-5 sm:p-6">
      <p className="text-sm font-semibold text-brand-700">
        Câu {index + 1} · {question.category}
      </p>
      <h3 className="mt-1.5 text-xl font-semibold leading-snug tracking-[-0.01em] text-slate-900">
        {question.question}
      </h3>
      <div className="mt-4 space-y-2" role="radiogroup" aria-label={`Đáp án câu ${index + 1}`}>
        {question.options.map((opt, i) => {
          const selected = answer === i
          return (
            <Button
              key={opt}
              variant="ghost"
              role="radio"
              aria-checked={selected}
              onClick={() => onAnswer(question.id, i)}
              className={cn(
                'h-auto w-full justify-start gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-normal hover:bg-transparent active:scale-[0.99]',
                selected
                  ? 'bg-brand-50 font-medium text-brand-800 ring-2 ring-brand-600 hover:bg-brand-50'
                  : 'bg-slate-50 text-slate-800 ring-1 ring-black/5 hover:bg-slate-100',
              )}
            >
              <span
                className={cn(
                  'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                  selected
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-white',
                )}
                aria-hidden="true"
              >
                {selected ? <Check className="h-3 w-3" strokeWidth={3} /> : null}
              </span>
              {opt}
            </Button>
          )
        })}
      </div>
    </li>
  )
}

function ScoreSummary({ quiz, answers, result, onRestart }) {
  return (
    <div className="space-y-6">
      <section className="cbt-surface ed-rise px-6 py-10 text-center" aria-label="Kết quả quiz">
        <div className="text-8xl font-bold leading-none tracking-[-0.05em] tabular-nums text-brand-700">
          {result.percentage}
          <span className="ml-1 text-4xl font-semibold text-slate-400">%</span>
        </div>
        <h2 className="mt-4 text-xl font-semibold text-slate-900">
          {result.score}/{result.maxScore} câu đúng
        </h2>
        <p className="mx-auto mt-1 max-w-md text-[15px] text-slate-600">
          {quizFeedback(result.percentage)}
        </p>
        <Button className="mt-6" variant="brand" size="lg" onClick={onRestart}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Làm quiz mới
        </Button>
      </section>

      <ol
        className="cbt-surface cbt-reveal divide-y divide-slate-900/[0.06] overflow-hidden"
        role="list"
        aria-label="Đáp án chi tiết"
      >
        {quiz.map((q, i) => {
          const correct = answers[q.id] === q.correctIndex
          return (
            <li key={q.id} role="listitem" className="flex items-start gap-3 px-5 py-4">
              <span
                className={cn(
                  'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white',
                  correct ? 'bg-emerald-500' : 'bg-rose-500',
                )}
              >
                {correct ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={3} aria-label="Đúng" />
                ) : (
                  <X className="h-3.5 w-3.5" strokeWidth={3} aria-label="Sai" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-slate-900">
                  Câu {i + 1}: {q.question}
                </p>
                {!correct ? (
                  <p className="mt-1 text-sm text-slate-700">
                    Đáp án đúng: <strong>{q.options[q.correctIndex]}</strong>
                  </p>
                ) : null}
                <p className="mt-1 text-sm text-slate-500">{q.explanation}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/**
 * @file ClientQuizPage — AI-generated CBT quiz.
 * 3 modes: Random | By category | By completed handouts.
 *
 * Nhân vật chính thay đổi theo bước: chế độ (khi chọn), câu hỏi (khi làm),
 * phần trăm điểm (khi xong).
 */
export function ClientQuizPage({ embedded = false }) {
  const [mode, setMode] = useState('random')
  const [category, setCategory] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const push = useToastStore((s) => s.push)

  const categories = getQuestionCategories()
  const answeredCount = Object.keys(answers).length

  const start = () => {
    const next =
      mode === 'category' && category
        ? generateQuiz({ count: 5, categories: [category] })
        : generateQuiz({ count: 5 })
    setQuiz(next)
    setAnswers({})
    setSubmitted(false)
  }

  const handleAnswer = (qid, idx) => {
    if (submitted) return
    setAnswers((prev) => ({ ...prev, [qid]: idx }))
  }

  const submit = () => {
    setSubmitted(true)
    const scored = scoreQuiz(quiz, answers)
    push('info', `Điểm: ${scored.score}/${scored.maxScore} (${scored.percentage}%)`)
  }

  const restart = () => {
    setQuiz(null)
    setSubmitted(false)
    setAnswers({})
  }

  const result = quiz && submitted ? scoreQuiz(quiz, answers) : null

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 py-6 sm:py-8">
      {!embedded && (
        <ClientPageHeader
          title="Ôn tập nhanh"
          description="Ôn tập tự do với câu hỏi AI tạo từ tài liệu và chương trình của bạn. Kết quả không tính vào bài được giao và không lưu lại."
        />
      )}

      {!quiz ? (
        <section className="cbt-surface ed-rise space-y-6 p-5 sm:p-7" aria-label="Chọn chế độ quiz">
          <h2 className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
            Chọn chế độ ôn tập
          </h2>
          <ModePicker mode={mode} onChange={setMode} />

          {mode === 'category' ? (
            <div className="space-y-2">
              <span id="quiz-category-label" className="text-sm font-semibold text-slate-700">
                Chủ đề
              </span>
              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-labelledby="quiz-category-label"
              >
                {categories.map((c) => (
                  <Button
                    key={c}
                    variant="ghost"
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                    className={`cbt-filter-pill ${category === c ? 'active' : ''}`}
                  >
                    {c}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}

          <Button
            variant="brand"
            size="lg"
            onClick={start}
            disabled={mode === 'category' && !category}
          >
            Bắt đầu ôn tập <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Button>
        </section>
      ) : null}

      {quiz && !submitted ? (
        <div className="space-y-4">
          <div className="sticky top-2 z-10 flex items-center gap-4 rounded-full bg-white/85 py-2 pl-5 pr-2 shadow-sm ring-1 ring-black/10 backdrop-blur-xl">
            <div className="min-w-0 flex-1">
              <div
                className="flex gap-1"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={quiz.length}
                aria-valuenow={answeredCount}
                aria-label="Tiến độ trả lời"
              >
                {quiz.map((q) => (
                  <span
                    key={q.id}
                    className={cn(
                      'h-1.5 flex-1 rounded-full transition-colors duration-200',
                      answers[q.id] !== undefined ? 'bg-brand-600' : 'bg-slate-200',
                    )}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs tabular-nums text-slate-600">
                Câu {answeredCount}/{quiz.length}
              </p>
            </div>
            <Button
              variant="brand"
              size="sm"
              onClick={submit}
              disabled={answeredCount < quiz.length}
            >
              Nộp bài
            </Button>
          </div>

          <ol className="space-y-4" role="list" aria-label="Câu hỏi quiz">
            {quiz.map((q, qi) => (
              <QuestionCard
                key={q.id}
                question={q}
                index={qi}
                answer={answers[q.id]}
                onAnswer={handleAnswer}
              />
            ))}
          </ol>
        </div>
      ) : null}

      {result ? (
        <ScoreSummary quiz={quiz} answers={answers} result={result} onRestart={restart} />
      ) : null}
    </div>
  )
}
