/**
 * @file SubmissionInbox.jsx — hộp thư chấm bài tập (handout).
 *
 * Tách khỏi `TherapistNotesPage` khi thêm tab "Kết quả quiz" để mỗi tab nằm
 * trong 1 file riêng, thay vì 1 file 500 dòng chứa 2 việc không liên quan.
 *
 * BUG ĐÃ SỬA (P0 — "điểm dính giữa 2 người"):
 * - Trước đây render `<SubmissionDetail submission={selected} />` KHÔNG có
 *   `key`, nên React tái sử dụng đúng instance cũ và `useState(submission.score)`
 *   chỉ chạy 1 lần → điểm đã chấm của người A hiện sang người B.
 *   Nay dùng `key={selected.id}` để remount component khi đổi người.
 * - `SUBMISSIONS` nằm trong `useState` và nút "Gửi điểm" thực sự cập nhật
 *   state (trước đây chỉ `toast`, không lưu gì cả).
 */

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  Save,
  Search,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import { useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Button, Card, CardContent, Input, Label, Textarea } from '@/components/ui'
import { formatDate } from '@/core/format'
import { useAiThoughtCoach } from '@/features/ai/data/useAi'
import { generateRubric } from '@/features/treatment/domain/handoutEngine'
import { cn } from '@/lib/utils'

const SEED_SUBMISSIONS = [
  {
    id: 's-1',
    client: 'Nguyễn Văn A',
    clientId: 'c-001',
    handoutId: 'thought-record-7col',
    title: 'Thought Record 7-cột (Buổi 3)',
    submittedAt: '2026-10-02',
    status: 'pending',
    formData: {
      situation: 'Bị sếp phê bình trước nhóm',
      automaticThought: 'Mình vô dụng, không ai tôn trọng mình',
      emotion: 'Buồn (80), Tức giận (60)',
      evidenceFor: 'Hay bị phê bình, nhiều sai sót gần đây',
      evidenceAgainst: 'Được khen thưởng 3 lần trong năm, đồng nghiệp hay hỏi ý kiến',
      alternativeThought: 'Mình có thể học hỏi từ feedback để phát triển, đây không phải dấu hiệu vô dụng',
      rateMoodNow: 50,
    },
  },
  {
    id: 's-2',
    client: 'Trần Thị B',
    clientId: 'c-002',
    handoutId: 'mood-monitoring-chart',
    title: 'Mood Monitoring Chart tuần 1',
    submittedAt: '2026-10-01',
    status: 'pending',
    formData: { week: 'CN-T7' },
  },
  {
    id: 's-3',
    client: 'Lê Văn C',
    clientId: 'c-003',
    handoutId: 'solved-problem-solving',
    title: 'SOLVED Problem-Solving',
    submittedAt: '2026-09-30',
    status: 'graded',
    score: 85,
    feedback: 'Hoàn thành tốt 6 bước',
  },
  {
    id: 's-4',
    client: 'Phạm K.D',
    clientId: 'c-004',
    handoutId: 'abc-functional',
    title: 'ABC Functional Analysis',
    submittedAt: '2026-09-29',
    status: 'graded',
    score: 90,
    feedback: 'Phân tích rõ ràng, nhận diện được short vs long-term consequences',
  },
]

/**
 * @returns {import('react').ReactElement}
 */
export function SubmissionInbox() {
  const [tab, setTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  // BUG P0: submissions giờ là state thật để điểm đã chấm không bị mất/ghi đè.
  const [submissions, setSubmissions] = useState(SEED_SUBMISSIONS)

  const filtered = submissions.filter((s) => {
    if (tab === 'pending' && s.status !== 'pending') return false
    if (tab === 'graded' && s.status !== 'graded') return false
    if (search && !s.client.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const selected = filtered.find((s) => s.id === selectedId) || filtered[0]

  /**
   * Lưu điểm + nhận xét. `commit` = true thì chuyển sang trạng thái 'graded'.
   * Immutability: luôn trả mảng mới, không mutate object cũ.
   */
  const saveGrade = (id, score, feedback, commit) => {
    setSubmissions((prev) =>
      prev.map((s) =>
        s.id === id
          ? {
              ...s,
              score,
              feedback,
              status: commit ? 'graded' : s.status,
              gradedAt: commit ? new Date().toISOString() : s.gradedAt,
            }
          : s,
      ),
    )
  }

  return (
    <div className="space-y-4">
      {/* Tabs + search */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div className="flex gap-2" role="tablist" aria-label="Lọc bài nộp">
            {[
              { id: 'pending', label: 'Cần chấm', count: submissions.filter((s) => s.status === 'pending').length },
              { id: 'graded', label: 'Đã chấm', count: submissions.filter((s) => s.status === 'graded').length },
              { id: 'all', label: 'Tất cả', count: submissions.length },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  'flex items-center gap-1 rounded-lg px-3 py-1.5 text-sm transition',
                  tab === t.id
                    ? 'bg-brand-500 text-white'
                    : 'text-[var(--color-muted)] hover:bg-brand-50',
                )}
              >
                {t.label}
                <Badge variant={tab === t.id ? 'brand' : 'info'} className="ml-1">
                  {t.count}
                </Badge>
              </button>
            ))}
          </div>
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <Input
              placeholder="Tìm theo tên..."
              aria-label="Tìm bài nộp theo tên"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* List */}
        <div className="cbt-stagger space-y-2 lg:col-span-1">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-[var(--color-muted)]">
                <Inbox className="mx-auto h-12 w-12 opacity-30" />
                <p className="mt-2">Không có bài cần chấm</p>
              </CardContent>
            </Card>
          ) : (
            filtered.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-current={selected?.id === s.id}
                onClick={() => setSelectedId(s.id)}
                className={cn(
                  'w-full rounded-lg border p-3 text-left transition',
                  selected?.id === s.id
                    ? 'border-brand-500 bg-brand-50'
                    : 'border-[var(--color-border)] hover:border-brand-300',
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                    {s.client.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">{s.client}</div>
                    <div className="truncate text-xs text-[var(--color-muted)]">{s.title}</div>
                  </div>
                  {s.status === 'pending' ? (
                    <Badge variant="warning">Mới</Badge>
                  ) : (
                    <Badge variant="success">{s.score}</Badge>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--color-muted)]">
                  <Clock className="h-3 w-3" />
                  {s.submittedAt}
                </div>
              </button>
            ))
          )}
        </div>

        {/* Detail — key bắt buộc để reset state khi đổi người (bug P0) */}
        <div className="lg:col-span-2">
          {selected ? (
            <SubmissionDetail key={selected.id} submission={selected} onSave={saveGrade} />
          ) : (
            <Card>
              <CardContent className="p-12 text-center text-[var(--color-muted)]">
                Chọn submission để xem chi tiết
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * @param {object} props
 * @param {object} props.submission
 * @param {function} props.onSave - (id, score, feedback, commit) => void
 */
function SubmissionDetail({ submission, onSave }) {
  const push = useToastStore((s) => s.push)
  const [score, setScore] = useState(submission.score ?? 0)
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const aiThoughtCoach = useAiThoughtCoach()

  const suggested = submission.formData
    ? generateRubric(submission.handoutId, submission.formData)
    : null

  /**
   * Dùng AI (kimi-k3) để draft nhận xét cá nhân hoá cho thân chủ từ formData.
   * Đặc biệt hữu ích cho thought-record: distortion + balanced thought → mẫu
   * nhận xét dựa trên CBT, counselor review + sửa trước khi gửi.
   */
  const draftAIFeedback = () => {
    const thoughts = submission.formData?.automaticThought ?? submission.formData?.thoughts ?? ''
    if (!thoughts || thoughts.trim().length < 5) {
      push('warning', 'Cần có automaticThought để AI draft nhận xét.')
      return
    }
    aiThoughtCoach.mutate(
      {
        automaticThoughts: thoughts,
        emotions: submission.formData?.emotion
          ? submission.formData.emotion.split(',').map((s) => s.trim())
          : [],
        situation: submission.formData?.situation ?? '',
      },
      {
        onSuccess: (result) => {
          if (!result) {
            push('error', 'AI không trả lời — vui lòng tự soạn nhận xét.')
            return
          }
          const draft =
            `${result.balancedThought}\n\n` +
            `Gợi ý thảo luận:\n${result.socraticQuestions.map((q) => `- ${q}`).join('\n')}\n\n` +
            `Distortion nhận diện: ${result.distortions.map((d) => d.type).join(', ')}.`
          setFeedback(draft)
          push('success', 'AI đã draft nhận xét. Vui lòng review trước khi gửi.')
        },
        onError: () => push('error', 'AI không trả lời — vui lòng tự soạn nhận xét.'),
      },
    )
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        {/* Header */}
        <div className="flex items-center gap-3 rounded-lg bg-brand-50 p-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white">
            <UserIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold">{submission.client}</div>
            <div className="text-xs text-[var(--color-muted)]">
              {submission.title} • Nộp ngày {formatDate(submission.submittedAt)}
            </div>
          </div>
        </div>

        {/* AI suggested rubric */}
        {suggested && (
          <div className="rounded-lg border border-purple-200 bg-purple-50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-bold text-purple-900">
                <Sparkles className="h-4 w-4" />
                AI-suggested rubric
              </h3>
              <Badge variant="info">{suggested.score}/{suggested.maxScore}</Badge>
            </div>
            <p className="mt-2 text-sm text-purple-800">{suggested.feedback}</p>
            <div className="mt-2 space-y-1 text-xs">
              {suggested.criteria?.map((c) => (
                <div key={c.key} className="flex items-center gap-2">
                  {c.filled ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 text-amber-500" />
                  )}
                  <span className={c.filled ? '' : 'text-[var(--color-muted)]'}>
                    {c.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form data preview */}
        {submission.formData && (
          <div>
            <h3 className="mb-2 font-bold">Nội dung bài nộp</h3>
            <div className="space-y-2 rounded-lg bg-brand-50 p-4 text-sm">
              {Object.entries(submission.formData).map(([k, v]) => (
                <div key={k}>
                  <strong className="text-[var(--color-muted)]">{k}:</strong>{' '}
                  {String(v).substring(0, 200)}
                  {String(v).length > 200 && '...'}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grade */}
        <div className="space-y-3 border-t pt-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`score-${submission.id}`}>Điểm (0-100)</Label>
              <div className="flex items-center gap-3">
                <input
                  id={`score-${submission.id}`}
                  type="range"
                  min="0"
                  max="100"
                  value={score}
                  onChange={(e) => setScore(Number(e.target.value))}
                  className="flex-1"
                />
                <span className="w-12 text-right text-2xl font-bold text-brand-700">
                  {score}
                </span>
              </div>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor={`feedback-${submission.id}`}>Nhận xét cho thân chủ</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={draftAIFeedback}
                disabled={aiThoughtCoach.isPending}
              >
                <Sparkles className="mr-1 h-3 w-3" />
                {aiThoughtCoach.isPending ? 'AI đang soạn...' : 'AI draft nhận xét'}
              </Button>
            </div>
            <Textarea
              id={`feedback-${submission.id}`}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              placeholder="Nhận xét chi tiết..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t pt-3">
          <Button
            variant="outline"
            onClick={() => {
              onSave?.(submission.id, score, feedback, false)
              push('info', `Đã lưu nháp ${score}/100 cho ${submission.client}`)
            }}
          >
            Lưu nháp
          </Button>
          <Button
            variant="brand"
            onClick={() => {
              onSave?.(submission.id, score, feedback, true)
              push('success', `Đã chấm ${score}/100 cho ${submission.client}`)
            }}
          >
            <Save className="h-4 w-4" /> Gửi điểm & phản hồi
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
