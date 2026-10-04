/**
 * @file TherapistQuizBankPage — kho câu hỏi do tham vấn viên tự soạn.
 *
 * LÝ DO TÁCH RIÊNG:
 * `QuizBuilder` gắn câu hỏi vào 1 quiz cụ thể; nếu muốn dùng lại cùng câu cho
 * buổi khác phải soạn lại từ đầu. Kho câu hỏi tách "soạn" khỏi "giao": soạn 1
 * lần → lưu vào kho → kéo ra ghép thành bài cho bất kỳ buổi nào.
 *
 * Lưu ý: AI sinh ở đây chỉ là bộ sinh câu hỏi theo mẫu có sẵn trong
 * `aiQuizGen.js` (seed từ Provider Guide) — chưa gọi LLM. Nói rõ điều này
 * trên UI để tham vấn viên không hiểu nhầm là AI tự hiểu nội dung buổi học.
 */

import { useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import {
  Copy,
  Library,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, Input, Textarea } from '@/components/ui'
import { useToastStore } from '@/app/providers/toastStore'
import {
  getBankQuestions,
  removeBankQuestion,
  saveBankQuestions,
} from '@/data/mockQuizBank'
import { TYPE_LABELS, emptyQuestion } from '@/features/quiz/domain/quizSchema'
import { generateQuizFromText } from '@/features/quiz/domain/aiQuizAdapter'
import {
  TOPIC_GROUPS,
  countByType,
  filterBankQuestions,
  inferTopic,
  questionPreview,
} from '@/features/quiz/domain/quizBankFilter'
import { formatDate } from '@/core/format'
import { cn } from '@/lib/utils'

const QUIZ_BANK_KEY = ['quiz-bank']

export function TherapistQuizBankPage() {
  const queryClient = useQueryClient()
  const push = useToastStore((s) => s.push)

  const [version, setVersion] = useState(0)
  const [type, setType] = useState('all')
  const [topic, setTopic] = useState('all')
  const [search, setSearch] = useState('')
  const [aiPrompt, setAiPrompt] = useState('')
  const [aiCount, setAiCount] = useState(5)

  // Đọc thẳng localStorage mỗi lần render (metadata nhỏ, không cần query
  // cache). `version` là tín hiệu ép tính lại sau mỗi lần ghi.
  const all = useMemo(() => getBankQuestions(), [version])
  const visible = useMemo(
    () => filterBankQuestions(all, { type, topic, search }),
    [all, type, topic, search],
  )
  const byType = useMemo(() => countByType(all), [all])
  const maxType = byType[0]?.count || 1

  const refresh = () => {
    setVersion((v) => v + 1)
    queryClient.invalidateQueries({ queryKey: QUIZ_BANK_KEY })
  }

  const handleGenerate = () => {
    // BUG P0 ĐÃ SỬA — nhánh "không nhập prompt" gọi thẳng `generateQuiz` (hàm
    // của `aiQuizGen.js`, trả `{ question, options: string[], correctIndex }`)
    // rồi spread thẳng vào object theo schema mới (`prompt`, `options: [{id,text}]`,
    // `correctOptionId`). Kết quả: `prompt` rỗng nên danh sách hiện "· · ·"
    // và câu hỏi không chấm được. Nay cả 2 nhánh đều đi qua `aiQuizAdapter`.
    const generated = aiPrompt.trim()
      ? generateQuizFromText({ text: aiPrompt, count: aiCount, types: ['mcq'] })
      : generateQuizFromText({ text: '', count: aiCount, types: ['mcq'] })
    if (!generated.length) {
      push('warning', 'Không sinh được câu hỏi nào. Thử đổi nội dung prompt.')
      return
    }
    const questions = generated.map((q, i) => ({ ...emptyQuestion('mcq', i), ...q }))
    saveBankQuestions(questions, {
      topic: 'general-cbt',
      source: aiPrompt.trim() ? 'ai-text' : 'ai-bank',
    })
    refresh()
    push('success', `Đã thêm ${questions.length} câu hỏi vào kho.`)
  }

  const handleAddBlank = () => {
    saveBankQuestions([emptyQuestion('mcq', all.length)], { topic: 'other', source: 'manual' })
    refresh()
    push('info', 'Đã thêm 1 câu MCQ trống — bấm vào để sửa.')
  }

  const handleDuplicate = (q) => {
    saveBankQuestions([{ ...q, id: undefined, prompt: `${q.prompt || ''} (bản sao)`.trim() }], {
      topic: inferTopic(q),
      source: 'duplicate',
    })
    refresh()
    push('success', 'Đã nhân bản câu hỏi.')
  }

  const handleDelete = (q) => {
    if (!confirm(`Xoá câu hỏi "${questionPreview(q).slice(0, 50)}…"?`)) return
    removeBankQuestion(q.id)
    refresh()
    push('info', 'Đã xoá khỏi kho.')
  }

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Ngân hàng</h6>
        <h4>Câu hỏi <em>tái sử dụng</em></h4>
        <p>
          Soạn câu hỏi một lần, lưu vào kho để dùng lại cho nhiều buổi và nhiều
          bệnh nhân — không phải viết lại từ đầu mỗi lần giao.
        </p>
      </div>

      {/* Sinh nhanh */}
      <Card className="border-l-4 border-l-brand-500">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-eduwell text-white">
              <Wand2 className="h-4 w-4" />
            </div>
            <div>
              <h4 className="font-bold">Sinh câu hỏi hàng loạt</h4>
              <p className="text-[11px] text-[var(--color-muted)]">
                Bộ sinh dựng sẵn từ Brief CBT Provider Guide (≈30 câu nền). Để trống
                prompt để lấy ngẫu nhiên, hoặc dán nội dung buổi học để lọc theo chủ
                đề.
              </p>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-[1fr_120px_auto]">
            <div>
              <label htmlFor="qb-prompt" className="sr-only">
                Nội dung buổi học
              </label>
              <Textarea
                id="qb-prompt"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="VD: Buổi 3 — Nhận diện 11 cognitive distortions và cách challenging"
                rows={2}
                className="text-sm"
              />
            </div>
            <div>
              <label htmlFor="qb-count" className="sr-only">
                Số câu
              </label>
              <Input
                id="qb-count"
                type="number"
                value={aiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                min={1}
                max={20}
                placeholder="Số câu"
              />
            </div>
            <Button variant="brand" onClick={handleGenerate} className="self-end">
              <Sparkles className="mr-1.5 h-4 w-4" /> Sinh & lưu
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleAddBlank}>
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Thêm câu trống để tự viết
            </Button>
            {TOPIC_GROUPS.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setAiPrompt(g.label)}
                className="rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-[11px] text-[var(--color-muted)] transition hover:border-brand-300 hover:text-brand-700"
              >
                {g.label}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Thống kê theo dạng */}
      {byType.length > 0 && (
        <Card>
          <CardContent className="p-5">
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold">
              <Library className="h-4 w-4 text-brand-500" />
              Kho hiện có {all.length} câu — phân bố theo dạng
            </h4>
            <div className="space-y-1.5">
              {byType.map(({ type: t, count }) => (
                <div key={t} className="flex items-center gap-2">
                  <span className="w-32 shrink-0 truncate text-xs">
                    {TYPE_LABELS[t]?.icon} {TYPE_LABELS[t]?.label || t}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface-2)]">
                    <div
                      className="h-full rounded-full bg-eduwell"
                      style={{ width: `${(count / maxType) * 100}%` }}
                    />
                  </div>
                  <span className="w-8 shrink-0 text-right text-xs font-bold text-brand-700">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bộ lọc */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm trong nội dung câu hỏi…"
            className="pl-9"
            aria-label="Tìm câu hỏi"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="cbt-input-pill h-10 text-sm"
          aria-label="Lọc theo dạng câu hỏi"
        >
          <option value="all">— Mọi dạng —</option>
          {Object.entries(TYPE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v.icon} {v.label}
            </option>
          ))}
        </select>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="cbt-input-pill h-10 text-sm"
          aria-label="Lọc theo chủ đề"
        >
          <option value="all">— Mọi chủ đề —</option>
          {TOPIC_GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </div>

      {/* Danh sách */}
      {visible.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Library className="mx-auto h-10 w-10 text-[var(--color-muted)]" />
            <h3 className="mt-2 text-base font-bold">
              {all.length === 0 ? 'Kho câu hỏi còn trống' : 'Không có câu nào khớp bộ lọc'}
            </h3>
            <p className="mt-1 text-sm text-[var(--color-muted)]">
              {all.length === 0
                ? 'Bấm "Sinh & lưu" để tạo hàng loạt, hoặc thêm câu trống để tự viết.'
                : 'Thử đổi dạng, chủ đề hoặc xoá ô tìm kiếm.'}
            </p>
            {all.length === 0 && (
              <Button variant="brand" className="mt-4" onClick={handleGenerate}>
                <Sparkles className="mr-1.5 h-4 w-4" /> Sinh câu hỏi đầu tiên
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {visible.map((q) => (
            <BankRow
              key={q.id}
              question={q}
              onDuplicate={handleDuplicate}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function BankRow({ question, onDuplicate, onDelete }) {
  const meta = TYPE_LABELS[question.type] || { icon: '❔', label: question.type }
  const topic = TOPIC_GROUPS.find((g) => g.id === inferTopic(question))
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-2)] p-3 transition hover:border-brand-300">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="brand" className="text-[10px]">
            {meta.icon} {meta.label}
          </Badge>
          {topic && (
            <Badge variant="info" className="text-[10px]">
              {topic.label}
            </Badge>
          )}
          <span className="text-[10px] text-[var(--color-muted)]">
            {question.points || 1} điểm
            {question.updatedAt ? ` · ${formatDate(question.updatedAt)}` : ''}
          </span>
        </div>
        <p
          className={cn(
            'mt-1 text-sm',
            question.prompt ? 'font-medium' : 'italic text-[var(--color-muted)]',
          )}
        >
          {questionPreview(question)}
        </p>
      </div>
      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={() => onDuplicate(question)}
          aria-label="Nhân bản câu hỏi"
          className="rounded p-1.5 text-[var(--color-muted)] transition hover:bg-brand-50 hover:text-brand-700"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDelete(question)}
          aria-label="Xoá câu hỏi"
          className="rounded p-1.5 text-[var(--color-muted)] transition hover:bg-red-50 hover:text-red-600"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  )
}
