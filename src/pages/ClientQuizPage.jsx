import {
  Brain,
  CheckCircle2,
  ChevronRight,
  RefreshCw,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { EditorialHero } from '@/components/ui/editorial'
import {
  generateQuiz,
  getQuestionCategories,
  scoreQuiz,
  quizFeedback,
} from '@/features/quiz/domain/aiQuizGen'

/**
 * @file ClientQuizPage — AI-generated CBT quiz.
 * 3 modes: Random | By category | By completed handouts.
 */
export function ClientQuizPage() {
  const [mode, setMode] = useState('random')
  const [category, setCategory] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const push = useToastStore((s) => s.push)

  const categories = getQuestionCategories()

  const start = () => {
    let q
    if (mode === 'category' && category) {
      q = generateQuiz({ count: 5, categories: [category] })
    } else {
      q = generateQuiz({ count: 5 })
    }
    setQuiz(q)
    setAnswers({})
    setSubmitted(false)
  }

  const handleAnswer = (qid, idx) => {
    if (submitted) return
    setAnswers({ ...answers, [qid]: idx })
  }

  const submit = () => {
    setSubmitted(true)
    const result = scoreQuiz(quiz, answers)
    push('info', `Điểm: ${result.score}/${result.maxScore} (${result.percentage}%)`)
  }

  const result = quiz && submitted ? scoreQuiz(quiz, answers) : null

  return (
    <div className="space-y-6">
      <EditorialHero
        title="Quiz"
        em="CBT"
        description="AI tạo câu hỏi từ nội dung các tài liệu và chương trình giảng dạy của bạn."
      />

      {!quiz && (
        <Card>
          <CardContent className="space-y-4 p-6">
            <SectionHeading size="sm" eyebrow="Bắt đầu" title="Chọn chế độ quiz" />

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                {
                  id: 'random',
                  label: 'Ngẫu nhiên',
                  icon: Sparkles,
                  desc: '5 câu từ tất cả chủ đề',
                },
                { id: 'category', label: 'Theo chủ đề', icon: Target, desc: '5 câu tập trung' },
                {
                  id: 'handouts',
                  label: 'Theo bài tập đã làm',
                  icon: Brain,
                  desc: 'Từ handout của bạn',
                },
              ].map((m) => {
                const Icon = m.icon
                return (
                  <button
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`rounded-lg border-2 p-4 text-left transition ${
                      mode === m.id
                        ? 'border-brand-500 bg-brand-50'
                        : 'border-[var(--color-border)] hover:border-brand-300'
                    }`}
                  >
                    <Icon className="h-5 w-5 text-brand-600" />
                    <h3 className="mt-2 font-bold">{m.label}</h3>
                    <p className="text-xs text-[var(--color-muted)]">{m.desc}</p>
                  </button>
                )
              })}
            </div>

            {mode === 'category' && (
              <div className="space-y-2">
                <span id="quiz-category-label" className="text-sm font-medium">
                  Chủ đề
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-labelledby="quiz-category-label"
                >
                  {categories.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCategory(c)}
                      className={`cbt-filter-pill ${category === c ? 'active' : ''}`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <Button
              variant="brand"
              size="lg"
              onClick={start}
              disabled={mode === 'category' && !category}
            >
              Bắt đầu quiz <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {quiz && !submitted && (
        <div className="space-y-4">
          <Card>
            <CardContent className="flex items-center justify-between p-3 text-sm">
              <span>
                Câu {Object.keys(answers).length}/{quiz.length}
              </span>
              <Button
                variant="brand"
                size="sm"
                onClick={submit}
                disabled={Object.keys(answers).length < quiz.length}
              >
                Nộp bài
              </Button>
            </CardContent>
          </Card>

          {quiz.map((q, qi) => (
            <Card key={q.id}>
              <CardContent className="p-6">
                <div className="flex items-start gap-2">
                  <Badge variant="info">Câu {qi + 1}</Badge>
                  <Badge variant="brand">{q.category}</Badge>
                </div>
                <h3 className="mt-2 text-base font-bold">{q.question}</h3>
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, i) => (
                    <button
                      key={i}
                      onClick={() => handleAnswer(q.id, i)}
                      className={`w-full rounded-lg border-2 p-3 text-left text-sm transition ${
                        answers[q.id] === i
                          ? 'border-brand-500 bg-brand-50'
                          : 'border-[var(--color-border)] hover:border-brand-300'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {result && (
        <Card>
          <CardContent className="space-y-4 p-6 text-center">
            <div className="text-5xl font-black text-brand-700">{result.percentage}%</div>
            <h2 className="text-xl font-bold">
              {result.score}/{result.maxScore} câu đúng
            </h2>
            <p className="text-[var(--color-muted)]">{quizFeedback(result.percentage)}</p>

            <div className="space-y-2 text-left">
              {quiz.map((q, i) => {
                const userAnswer = answers[q.id]
                const correct = userAnswer === q.correctIndex
                return (
                  <div
                    key={q.id}
                    className={`rounded-lg border p-3 text-sm ${
                      correct ? 'border-emerald-300 bg-emerald-50' : 'border-red-300 bg-red-50'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {correct ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      )}
                      <div>
                        <div className="font-medium">
                          Câu {i + 1}: {q.question}
                        </div>
                        {!correct && (
                          <div className="mt-1 text-xs">
                            Đáp án đúng: <strong>{q.options[q.correctIndex]}</strong>
                          </div>
                        )}
                        <div className="mt-1 text-xs italic">{q.explanation}</div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            <Button
              variant="brand"
              size="lg"
              onClick={() => {
                setQuiz(null)
                setSubmitted(false)
                setAnswers({})
              }}
            >
              <RefreshCw className="h-4 w-4" /> Làm quiz mới
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
