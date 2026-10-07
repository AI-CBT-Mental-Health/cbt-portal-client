/**
 * @file QuizBuilder.jsx — main UI cho therapist tạo quiz (14 dạng + Excel + AI + Manual).
 *
 * Layout:
 * ┌─────────────────────────────────────────────────────────┐
 * │ Header: Title, Description, Points total                 │
 * ├─────────────────────────────────────────────────────────┤
 * │ Tabs: [Tạo thủ công] [Upload Excel] [AI tạo]            │
 * ├─────────────────────────────────────────────────────────┤
 * │ Question list (drag-to-reorder, edit/delete)             │
 * ├─────────────────────────────────────────────────────────┤
 * │ Footer: [Lưu nháp] [Giao bài tập]                       │
 * └─────────────────────────────────────────────────────────┘
 */

import {
  Bot,
  CheckCircle2,
  FileSpreadsheet,
  Hand,
  Library,
  Save,
  Send,
  Trash2,
  Wand2,
} from 'lucide-react'
import { useCallback, useId, useState } from 'react'

import {
  AudioPromptEditor,
  FillBlankEditor,
  FlashcardEditor,
  HotspotEditor,
  LikertEditor,
  MatchingEditor,
  McqEditor,
  MemoryGameEditor,
  MultiSelectEditor,
  OrderingEditor,
  TrueFalseEditor,
  VideoPromptEditor,
  WheelEditor,
  WordBankEditor,
} from './QuestionEditor'

import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { copyQuestionFromBank } from '@/features/questionBank/domain/questionBank'
import { BankPicker } from '@/features/questionBank/ui/BankPicker'
import { generateQuizFromText } from '@/features/quiz/domain/aiQuizAdapter'
import { parseQuizFile, getCsvTemplate } from '@/features/quiz/domain/excelParser'
import { emptyQuestion, TYPE_LABELS, QUIZ_TYPES } from '@/features/quiz/domain/quizSchema'
import { useAiQuizGen } from '@/features/ai/data/useAi'
import { useToastStore } from '@/app/providers/toastStore'
import { cn } from '@/lib/utils'


const EDITORS = {
  mcq: McqEditor,
  multi: MultiSelectEditor,
  truefalse: TrueFalseEditor,
  matching: MatchingEditor,
  fillblank: FillBlankEditor,
  ordering: OrderingEditor,
  wordbank: WordBankEditor,
  flashcard: FlashcardEditor,
  hotspot: HotspotEditor,
  likert: LikertEditor,
  audio: AudioPromptEditor,
  video: VideoPromptEditor,
  memory: MemoryGameEditor,
  wheel: WheelEditor,
}

/**
 * @param {object} props
 * @param {object} props.initialQuiz - optional pre-fill
 * @param {function} props.onSave - (quiz) => void
 * @param {function} props.onAssign - (quiz, assignment) => void
 * @param {object} [props.courseContext] - { title, sessions } for AI tab
 */
export function QuizBuilder({ initialQuiz, onSave, onAssign, courseContext }) {
  const [quiz, setQuiz] = useState(() => ({
    id: initialQuiz?.id || `quiz-${Date.now()}`,
    title: initialQuiz?.title || '',
    description: initialQuiz?.description || '',
    passingScore: initialQuiz?.passingScore || 70,
    showFeedback: initialQuiz?.showFeedback || 'after-submit',
    questions: initialQuiz?.questions || [],
  }))
  const [mode, setMode] = useState('manual') // manual | excel | ai
  const [expandedIdx, setExpandedIdx] = useState(null)
  const [excelErrors, setExcelErrors] = useState([])
  const [aiPrompt, setAiPrompt] = useState(courseContext?.title || '')
  const [aiCount, setAiCount] = useState(5)
  const [aiTypes, setAiTypes] = useState(['mcq'])
  const aiQuizGen = useAiQuizGen()
  const { addToast } = useToastStore()

  const uid = useId()
  const titleId = `${uid}-title`
  const descId = `${uid}-desc`
  const passingId = `${uid}-passing`
  const feedbackId = `${uid}-feedback`
  const aiPromptId = `${uid}-ai-prompt`
  const aiCountId = `${uid}-ai-count`
  const aiTypesId = `${uid}-ai-types`

  const updateQuiz = (patch) => setQuiz((q) => ({ ...q, ...patch }))

  const updateQuestion = (idx, patch) => {
    updateQuiz({
      questions: quiz.questions.map((q, i) => (i === idx ? { ...q, ...patch } : q)),
    })
  }

  const addQuestion = (type) => {
    const newQ = emptyQuestion(type, quiz.questions.length)
    updateQuiz({ questions: [...quiz.questions, newQ] })
    setExpandedIdx(quiz.questions.length) // auto expand new
    setMode('manual')
  }

  /**
   * Thêm 1 câu có sẵn từ kho vào bài đang soạn.
   *
   * Việc sinh lại id (kể cả id option) do `copyQuestionFromBank` lo — xem
   * comment ở đó vì sao bắt buộc phải đổi id.
   */
  const addQuestionFromBank = (bankQuestion) => {
    const cloned = copyQuestionFromBank(bankQuestion, { index: quiz.questions.length })
    updateQuiz({ questions: [...quiz.questions, cloned] })
    setExpandedIdx(quiz.questions.length)
  }

  const removeQuestion = (idx) => {
    updateQuiz({ questions: quiz.questions.filter((_, i) => i !== idx) })
    setExpandedIdx(null)
  }

  const moveQuestion = (idx, dir) => {
    const j = idx + dir
    if (j < 0 || j >= quiz.questions.length) return
    const next = [...quiz.questions]
    ;[next[idx], next[j]] = [next[j], next[idx]]
    updateQuiz({ questions: next })
  }

  const totalPoints = quiz.questions.reduce((s, q) => s + (q.points || 1), 0)

  /* ---- Excel import ---- */
  const handleExcelFile = useCallback(async (file) => {
    const result = await parseQuizFile(file)
    if (result.questions.length) {
      updateQuiz({ questions: [...quiz.questions, ...result.questions] })
    }
    setExcelErrors(result.errors)
  }, [quiz.questions])

  const downloadCsvTemplate = () => {
    const csv = getCsvTemplate()
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'quiz-template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  /* ---- AI generation ---- */
  const handleAIGenerate = () => {
    // Đầu tiên thử kimi-k3 (Vilao). Nếu fail/timeout → fallback về seed bank.
    aiQuizGen.mutate(
      {
        topic: aiPrompt,
        questionTypes: aiTypes,
        count: aiCount,
        difficulty: 'medium',
      },
      {
        onSuccess: (result) => {
          if (result?.questions?.length > 0) {
            const newQuestions = result.questions.map((q, i) => {
              const base = emptyQuestion(q.type || 'mcq', quiz.questions.length + i)
              return { ...base, ...q }
            })
            updateQuiz({ questions: [...quiz.questions, ...newQuestions] })
            addToast({
              type: 'success',
              title: `AI đã tạo ${newQuestions.length} câu hỏi`,
              description: 'Vui lòng review trước khi lưu.',
            })
            return
          }
          // AI không trả về → fallback seed bank.
          const generated = generateQuizFromText({
            text: aiPrompt,
            count: aiCount,
            types: aiTypes,
          })
          const newQuestions = generated.map((q, i) => {
            const base = emptyQuestion(q.type || 'mcq', quiz.questions.length + i)
            return { ...base, ...q }
          })
          updateQuiz({ questions: [...quiz.questions, ...newQuestions] })
        },
      },
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card>
        <CardContent className="space-y-3 p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor={titleId} className="text-xs font-semibold text-[var(--color-muted)]">Tiêu đề quiz *</label>
              <Input
                id={titleId}
                value={quiz.title}
                onChange={(e) => updateQuiz({ title: e.target.value })}
                placeholder="VD: Buổi 4 — Unhelpful Thinking Styles"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={descId} className="text-xs font-semibold text-[var(--color-muted)]">Mô tả</label>
              <Input
                id={descId}
                value={quiz.description}
                onChange={(e) => updateQuiz({ description: e.target.value })}
                placeholder="Mục đích và hướng dẫn..."
              />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor={passingId} className="text-xs font-semibold text-[var(--color-muted)]">Điểm đạt (%)</label>
              <Input
                id={passingId}
                type="number"
                value={quiz.passingScore}
                onChange={(e) => updateQuiz({ passingScore: Number(e.target.value) })}
                min="0"
                max="100"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor={feedbackId} className="text-xs font-semibold text-[var(--color-muted)]">Hiển thị đáp án</label>
              <select
                id={feedbackId}
                value={quiz.showFeedback}
                onChange={(e) => updateQuiz({ showFeedback: e.target.value })}
                className="cbt-input-pill h-10 w-full text-sm"
              >
                <option value="immediate">Ngay sau mỗi câu</option>
                <option value="after-submit">Sau khi nộp bài</option>
                <option value="never">Không hiển thị</option>
              </select>
            </div>
            <div className="flex items-end justify-end">
              <Badge variant="brand" className="text-xs">
                {quiz.questions.length} câu · {totalPoints} điểm
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)]">
        {[
          { id: 'bank', label: 'Từ ngân hàng câu hỏi', icon: Library },
          { id: 'manual', label: 'Tạo thủ công', icon: Hand },
          { id: 'excel', label: 'Upload Excel/CSV', icon: FileSpreadsheet },
          { id: 'ai', label: 'AI tạo', icon: Bot },
        ].map((t) => {
          const Icon = t.icon
          const active = mode === t.id
          return (
            <button
              key={t.id}
              onClick={() => setMode(t.id)}
              className={cn(
                'flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition',
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900',
              )}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Bank tab — kéo câu có sẵn từ kho chung (admin) hoặc kho riêng. */}
      {mode === 'bank' && (
        <Card>
          <CardContent className="p-4">
            <BankPicker onPick={addQuestionFromBank} />
          </CardContent>
        </Card>
      )}

      {/* Manual tab — Add question picker */}
      {mode === 'manual' && (
        <Card>
          <CardContent className="p-4">
            <p className="mb-2 text-xs font-semibold text-[var(--color-muted)]">
              + Thêm câu hỏi (chọn 1 trong 14 dạng):
            </p>
            <div className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {QUIZ_TYPES.map((type) => {
                const meta = TYPE_LABELS[type]
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addQuestion(type)}
                    className="flex items-center gap-2 rounded-md border border-[var(--color-border)] p-2 text-left text-xs transition hover:border-brand-400 hover:bg-brand-50"
                  >
                    <span className="text-lg">{meta.icon}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold">{meta.label}</div>
                      <div className="truncate text-[10px] text-[var(--color-muted)]">
                        {meta.description}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Excel tab */}
      {mode === 'excel' && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" onClick={downloadCsvTemplate}>
                <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Tải template CSV
              </Button>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleExcelFile(e.target.files[0])}
                />
                <span className="inline-flex h-9 items-center rounded-md bg-brand-500 px-3 text-sm font-medium text-white hover:bg-brand-600">
                  <FileSpreadsheet className="mr-1.5 h-3.5 w-3.5" /> Upload file
                </span>
              </label>
              <span className="text-xs text-[var(--color-muted)]">
                Hỗ trợ .csv và .xlsx (tối đa 14 dạng — hiện tại template hỗ trợ MCQ, multi, T/F, fillblank)
              </span>
            </div>
            {excelErrors.length > 0 && (
              <div className="rounded-md bg-amber-50 p-2 text-xs">
                <strong>⚠ Có {excelErrors.length} lỗi:</strong>
                <ul className="mt-1 list-disc pl-5">
                  {excelErrors.slice(0, 5).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* AI tab */}
      {mode === 'ai' && (
        <Card>
          <CardContent className="space-y-3 p-4">
            <div className="space-y-1.5">
              <label htmlFor={aiPromptId} className="text-xs font-semibold text-[var(--color-muted)]">
                Prompt / Ngữ cảnh (text từ buổi học)
              </label>
              <Textarea
                id={aiPromptId}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Dán objectives + agenda của buổi học, hoặc ghi chú tình trạng bệnh nhân muốn kiểm tra..."
                rows={3}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor={aiCountId} className="text-xs font-semibold text-[var(--color-muted)]">Số câu</label>
                <Input
                  id={aiCountId}
                  type="number"
                  value={aiCount}
                  onChange={(e) => setAiCount(Number(e.target.value))}
                  min="1"
                  max="20"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor={aiTypesId} className="text-xs font-semibold text-[var(--color-muted)]">Dạng câu (multi)</label>
                <div className="flex flex-wrap gap-1">
                  {aiTypes.map((t) => (
                    <Badge key={t} variant="brand" className="text-[10px]">
                      {TYPE_LABELS[t]?.label || t}
                    </Badge>
                  ))}
                  <select
                    id={aiTypesId}
                    multiple
                    value={aiTypes}
                    onChange={(e) => {
                      const opts = Array.from(e.target.selectedOptions, (o) => o.value)
                      setAiTypes(opts)
                    }}
                    className="h-9 w-full rounded border px-1 text-xs"
                  >
                    {QUIZ_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]?.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
            <Button
              variant="brand"
              onClick={handleAIGenerate}
              disabled={!aiPrompt.trim() || aiQuizGen.isPending}
            >
              <Wand2 className="mr-1.5 h-4 w-4" />
              {aiQuizGen.isPending ? 'AI đang tạo...' : 'Generate với AI'}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Question list */}
      {quiz.questions.length > 0 && (
        <div className="space-y-2">
          <h4 className="flex items-center gap-2 text-sm font-bold">
            <CheckCircle2 className="h-4 w-4 text-brand-500" />
            Danh sách câu hỏi ({quiz.questions.length})
          </h4>
          {quiz.questions.map((q, i) => {
            const Editor = EDITORS[q.type]
            const isExpanded = expandedIdx === i
            return (
              <Card key={q.id} className="overflow-hidden">
                <div className="flex items-center gap-2 border-b bg-brand-50/40 p-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eduwell text-xs text-white">
                    {TYPE_LABELS[q.type]?.icon}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold">{q.prompt || '(câu hỏi trống)'}</p>
                    <p className="text-[10px] text-[var(--color-muted)]">
                      {TYPE_LABELS[q.type]?.label} · {q.points} điểm
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => moveQuestion(i, -1)}
                    disabled={i === 0}
                    className="h-7 w-7"
                  >
                    ↑
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => moveQuestion(i, 1)}
                    disabled={i === quiz.questions.length - 1}
                    className="h-7 w-7"
                  >
                    ↓
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setExpandedIdx(isExpanded ? null : i)}
                    className="h-7"
                  >
                    {isExpanded ? 'Thu gọn' : 'Sửa'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => removeQuestion(i)}
                    className="h-7 w-7 text-red-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {isExpanded && Editor && (
                  <Editor
                    question={q}
                    onChange={(patch) => updateQuestion(i, patch)}
                    onRemove={() => removeQuestion(i)}
                    index={i}
                  />
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <p className="text-xs text-[var(--color-muted)]">
          {quiz.questions.length} câu · {totalPoints} điểm
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => onSave?.(quiz)} disabled={!quiz.title || !quiz.questions.length}>
            <Save className="mr-1.5 h-4 w-4" />
            Lưu nháp
          </Button>
          <Button
            variant="brand"
            onClick={() => onAssign?.(quiz)}
            disabled={!quiz.title || !quiz.questions.length}
          >
            <Send className="mr-1.5 h-4 w-4" />
            Giao bài tập →
          </Button>
        </div>
      </div>
    </div>
  )
}