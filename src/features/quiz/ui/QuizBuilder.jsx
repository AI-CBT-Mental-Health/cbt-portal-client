/**
 * @file QuizBuilder.jsx — main UI cho therapist tạo quiz (14 dạng + Excel + AI + Manual).
 *
 * Layout (Phase 7b — editorial redesign):
 * ┌─────────────────────────────────────────────────────────┐
 * │ Header: Title (serif), Description, Settings, Meta      │
 * ├─────────────────────────────────────────────────────────┤
 * │ EditorialTabBar: [Kho] [Thủ công] [Excel] [AI]           │
 * ├─────────────────────────────────────────────────────────┤
 * │ EditorialSection per active tab (bank/manual/excel/ai)   │
 * │ Question list (EditorialRowList divide-y)                │
 * ├─────────────────────────────────────────────────────────┤
 * │ Footer: [Lưu nháp (inline-link)] [Giao bài tập (brand)]  │
 * └─────────────────────────────────────────────────────────┘
 *
 * Phase 7b: thay Card+grid 4 cột cũ cho Manual picker bằng EditorialRow
 * dạng divide-y + inline-link — đồng bộ với QuestionBankPage /
 * TherapistClientsPage. BankPicker (mode=bank) và QuestionEditor (khi
 * expand 1 câu) giữ nguyên pattern cũ vì là component chuyên biệt.
 */

import { FileSpreadsheet, Save, Send, Trash2, Wand2 } from 'lucide-react'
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

import { useToastStore } from '@/app/providers/toastStore'
import {
  Button,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  Input,
  MultiSelect,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'
import { useAiQuizGen } from '@/features/ai/data/useAi'
import { copyQuestionFromBank } from '@/features/questionBank/domain/questionBank'
import { BankPicker } from '@/features/questionBank/ui/BankPicker'
import { generateQuizFromText } from '@/features/quiz/domain/aiQuizAdapter'
import { parseQuizFile, getCsvTemplate } from '@/features/quiz/domain/excelParser'
import { emptyQuestion, TYPE_LABELS, QUIZ_TYPES } from '@/features/quiz/domain/quizSchema'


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
    <div className="space-y-8">
      {/* Header — editorial. Bỏ Card cũ, dùng EditorialSection pattern
          giống TherapistClientsPage / QuestionBankPage: heading serif + meta */}
      <section>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor={titleId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
            >
              Tiêu đề quiz <span className="text-red-500">*</span>
            </label>
            <Input
              id={titleId}
              value={quiz.title}
              onChange={(e) => updateQuiz({ title: e.target.value })}
              placeholder="VD: Buổi 4 — Unhelpful Thinking Styles"
              className="h-9 border-0 border-b border-slate-300 bg-transparent px-0 text-[16px] focus:border-brand-600 focus:outline-none focus:ring-0"
              style={{ fontFamily: 'var(--font-serif)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor={descId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
            >
              Mô tả
            </label>
            <Input
              id={descId}
              value={quiz.description}
              onChange={(e) => updateQuiz({ description: e.target.value })}
              placeholder="Mục đích và hướng dẫn..."
              className="h-9 text-sm"
            />
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label
              htmlFor={passingId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
            >
              Điểm đạt (%)
            </label>
            <Input
              id={passingId}
              type="number"
              value={quiz.passingScore}
              onChange={(e) => updateQuiz({ passingScore: Number(e.target.value) })}
              min="0"
              max="100"
              className="h-9 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor={feedbackId}
              className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
            >
              Hiển thị đáp án
            </label>
            <Select
              value={quiz.showFeedback}
              onValueChange={(v) => updateQuiz({ showFeedback: v })}
            >
              <SelectTrigger id={feedbackId} className="h-9 text-sm">
                <SelectValue placeholder="Chọn thời điểm" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="immediate">Ngay sau mỗi câu</SelectItem>
                <SelectItem value="after-submit">Sau khi nộp bài</SelectItem>
                <SelectItem value="never">Không hiển thị</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end justify-end">
            <span
              className="text-[12px] uppercase tracking-[0.14em] text-slate-500"
              data-testid="quiz-meta"
            >
              {quiz.questions.length} câu · {totalPoints} điểm
            </span>
          </div>
        </div>
      </section>

      {/* Tabs — dùng EditorialTabBar underline (giống QuestionBankPage) */}
      <EditorialTabBar
        tabs={[
          { id: 'bank', label: 'Từ ngân hàng câu hỏi' },
          { id: 'manual', label: 'Tạo thủ công' },
          { id: 'excel', label: 'Upload Excel/CSV' },
          { id: 'ai', label: 'AI tạo' },
        ]}
        active={mode}
        onChange={setMode}
      />

      {/* Bank tab — kéo câu có sẵn từ kho chung (admin) hoặc kho riêng. */}
      {mode === 'bank' && (
        <BankPicker onPick={addQuestionFromBank} />
      )}

      {/* Manual tab — Add question picker (inline-link editorial)
       *
       * Layout mới (Phase 7b): danh sách 14 dạng hiển thị dạng inline-link
       * chia cột 2 (sm:grid-cols-2), mỗi dòng có icon + label + dấu · ngăn
       * cách với description nhỏ bên dưới. Match pattern EditorialRow.
       * Trước đây là Card grid 4 cột với border + hover bg-brand-50 — quá
       * nặng, không đồng bộ với editorial của QuestionBankPage.
       */}
      {mode === 'manual' && (
        <EditorialSection
          title="Thêm câu hỏi"
          meta="Chọn 1 trong 14 dạng"
          animationDelay={0}
          className="border-b-0"
        >
          {/* Picker 14 dạng — đặt trong scroll viewport (max-h-96) để page không
              bị kéo dài khi thêm dạng mới trong tương lai. Thin scrollbar Tailwind
              chỉ hiện khi hover để giữ tone editorial (không có chrome dày). */}
          <ul className="max-h-96 divide-y divide-[var(--color-border)] overflow-y-auto pr-1 [scrollbar-width:thin] [scrollbar-color:theme(colors.slate.300)_transparent] hover:[&::-webkit-scrollbar]:w-1.5 hover:[&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-slate-300">
            {QUIZ_TYPES.map((type) => {
              const meta = TYPE_LABELS[type]
              return (
                <li key={type}>
                  <button
                    type="button"
                    onClick={() => addQuestion(type)}
                    data-testid={`add-question-${type}`}
                    className="group flex w-full items-baseline gap-3 py-3 text-left transition"
                  >
                    <span aria-hidden="true" className="text-[15px]">
                      {meta.icon}
                    </span>
                    <span
                      className="border-b border-transparent pb-0.5 text-[15px] font-medium text-slate-900 transition group-hover:border-brand-600 group-hover:text-brand-700"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {meta.label}
                    </span>
                    <span className="text-[12px] text-slate-500">· {meta.description}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </EditorialSection>
      )}

      {/* Excel tab */}
      {mode === 'excel' && (
        <EditorialSection
          title="Upload Excel/CSV"
          meta="Import hàng loạt"
          animationDelay={0}
          className="border-b-0"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Tải template CSV
              </button>
              <label className="cursor-pointer">
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleExcelFile(e.target.files[0])}
                />
                <span className="group inline-flex items-center gap-1.5 border-b border-brand-600 pb-0.5 text-[13px] font-medium text-brand-700 transition hover:border-brand-700">
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Upload file
                </span>
              </label>
              <span className="text-[12px] text-slate-500">
                Hỗ trợ .csv và .xlsx (tối đa 14 dạng — hiện tại template hỗ trợ MCQ, multi, T/F, fillblank)
              </span>
            </div>
            {excelErrors.length > 0 && (
              <div className="rounded-md border-2 border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                <strong>⚠ Có {excelErrors.length} lỗi:</strong>
                <ul className="mt-1 list-disc pl-5">
                  {excelErrors.slice(0, 5).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </EditorialSection>
      )}

      {/* AI tab — Phase 7b editorial redesign
       *
       * Vấn đề của version cũ (turn trước): 3 ô input cao bằng nhau xếp dọc
       * — nhìn giống form admin, không có narrative "đây là nơi bạn viết
       * prompt cho AI". Layout mới:
       *
       *   ┌─ Hero prompt (serif 18px textarea, lớn) ──────────────┐
       *   │ "Dán objectives + agenda của buổi học..."            │
       *   └────────────────────────────────────────────────────────┘
       *   Hoặc thử:  [Buổi 1 — CBT intro]  [Buổi 4 — Thinking] …
       *
       *   Số câu: [5]   Dạng: [MCQ, Multi]                [Generate →]
       *                                              ^-- Button brand đầy đủ
       */}
      {mode === 'ai' && (
        <EditorialSection
          title="AI tạo"
          meta="Sinh câu hỏi từ prompt"
          animationDelay={0}
          className="border-b-0"
        >
          <div className="space-y-6">
            {/* Hero — prompt textarea lớn, serif, làm điểm nhấn */}
            <div className="space-y-2">
              <label
                htmlFor={aiPromptId}
                className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
              >
                Prompt · Ngữ cảnh buổi học
              </label>
              <Textarea
                id={aiPromptId}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="Dán objectives + agenda của buổi học, hoặc ghi chú tình trạng bệnh nhân muốn kiểm tra..."
                rows={5}
                className="resize-y text-[18px] leading-relaxed"
                style={{ fontFamily: 'var(--font-serif)' }}
              />
              {/* Chips — 4 ví dụ prompt preset, click là fill vào textarea */}
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-1">
                <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                  Hoặc thử
                </span>
                {[
                  { label: 'Buổi 1 — CBT intro', prompt: 'Buổi 1: Giới thiệu CBT. Mục tiêu: hiểu mối liên hệ suy nghĩ - cảm xúc - hành vi. 5 câu trắc nghiệm cơ bản về cognitive triad.' },
                  { label: 'Buổi 4 — Thinking styles', prompt: 'Buổi 4: 7 unhelpful thinking styles (Beck). Tạo câu hỏi giúp bệnh nhân nhận diện distortion trong tình huống thực tế của họ.' },
                  { label: 'Buổi 7 — Behavioral activation', prompt: 'Buổi 7: Behavioral activation. Hoạt động → mood. Tạo câu hỏi về activity scheduling và pleasure/mastery rating.' },
                  { label: 'Ôn tập cuối khóa', prompt: 'Ôn tập toàn bộ 12 buổi CBT. 10 câu hỏi hỗn hợp (MCQ + multi + T/F) kiểm tra kiến thức cốt lõi.' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setAiPrompt(preset.prompt)}
                    className="group inline-flex items-center gap-1 border-b border-transparent pb-0.5 text-[12px] text-slate-500 transition hover:border-brand-600 hover:text-brand-700"
                  >
                    <Wand2 className="h-3 w-3" />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Settings inline — Số câu + Dạng câu hỏi + Generate CTA */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-t border-dashed border-[var(--color-border)] pt-4">
              <div className="flex flex-wrap items-end gap-6">
                <div className="space-y-1">
                  <label
                    htmlFor={aiCountId}
                    className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
                  >
                    Số câu
                  </label>
                  <Input
                    id={aiCountId}
                    type="number"
                    value={aiCount}
                    onChange={(e) => setAiCount(Number(e.target.value))}
                    min="1"
                    max="20"
                    className="h-9 w-20 text-sm"
                  />
                </div>
                <div className="min-w-[280px] flex-1 space-y-1">
                  <label
                    htmlFor={aiTypesId}
                    className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500"
                  >
                    Dạng câu hỏi · đã chọn {aiTypes.length}
                  </label>
                  <MultiSelect
                    id={aiTypesId}
                    options={QUIZ_TYPES.map((t) => ({
                      value: t,
                      label: TYPE_LABELS[t]?.label || t,
                      icon: TYPE_LABELS[t]?.icon,
                    }))}
                    value={aiTypes}
                    onChange={setAiTypes}
                    placeholder="Chọn 1 hoặc nhiều dạng câu..."
                  />
                </div>
              </div>
              <Button
                variant="brand"
                onClick={handleAIGenerate}
                disabled={!aiPrompt.trim() || aiQuizGen.isPending}
                className="shrink-0"
              >
                <Wand2 className="mr-1.5 h-4 w-4" />
                {aiQuizGen.isPending ? 'AI đang tạo...' : 'Generate →'}
              </Button>
            </div>
          </div>
        </EditorialSection>
      )}

      {/* Question list — EditorialRowList với divide-y + EditorialRow
       *
       * Trước đây mỗi câu là 1 Card có header bg-brand-50/40 + icon tròn —
       * nặng, không editorial. Nay flatten thành 1 danh sách divide-y, mỗi
       * row có icon leading + serif title + meta, action dùng inline-link.
       */}
      {quiz.questions.length > 0 && (
        <EditorialSection
          title="Danh sách câu hỏi"
          meta={`${quiz.questions.length} câu`}
          animationDelay={0}
          className="border-b-0"
        >
          <EditorialRowList stagger={0} increment={0} scroll="Danh sách câu hỏi">
            {quiz.questions.map((q, i) => {
              const Editor = EDITORS[q.type]
              const isExpanded = expandedIdx === i
              return (
                <EditorialRow key={q.id} size="lg">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span
                      aria-hidden="true"
                      className="text-[18px]"
                      title={TYPE_LABELS[q.type]?.label}
                    >
                      {TYPE_LABELS[q.type]?.icon}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className="truncate text-[16px] font-medium text-slate-900"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {q.prompt || '(câu hỏi trống)'}
                      </p>
                      <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-slate-500">
                        Câu {i + 1} · {TYPE_LABELS[q.type]?.label} · {q.points} điểm
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-[12px]">
                      <button
                        type="button"
                        onClick={() => moveQuestion(i, -1)}
                        disabled={i === 0}
                        className="border-b border-transparent pb-0.5 text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Di chuyển lên"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveQuestion(i, 1)}
                        disabled={i === quiz.questions.length - 1}
                        className="border-b border-transparent pb-0.5 text-slate-500 transition hover:border-slate-900 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30"
                        aria-label="Di chuyển xuống"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedIdx(isExpanded ? null : i)}
                        className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                      >
                        {isExpanded ? 'Thu gọn' : 'Sửa'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeQuestion(i)}
                        className="group inline-flex items-center gap-1.5 border-b border-rose-600 pb-0.5 text-[13px] font-medium text-rose-700 transition hover:border-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Xoá
                      </button>
                    </div>
                  </div>
                  {isExpanded && Editor && (
                    <div className="mt-4 border-t border-dashed border-[var(--color-border)] pt-4">
                      <Editor
                        question={q}
                        onChange={(patch) => updateQuestion(i, patch)}
                        onRemove={() => removeQuestion(i)}
                        index={i}
                      />
                    </div>
                  )}
                </EditorialRow>
              )
            })}
          </EditorialRowList>
        </EditorialSection>
      )}

      {/* Footer — inline-link + Button brand. Match pattern Editor + QuestionBank. */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
        <p className="text-[12px] uppercase tracking-[0.14em] text-slate-500">
          {quiz.questions.length} câu · {totalPoints} điểm
        </p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onSave?.(quiz)}
            disabled={!quiz.title || !quiz.questions.length}
            className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" /> Lưu nháp
          </button>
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