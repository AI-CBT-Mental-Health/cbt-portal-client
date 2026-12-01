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
 * - Danh sách bài nộp lấy từ API (`useSubmissions`) và nút "Gửi điểm" gọi
 *   `POST /exercises/:id/grade` (trước đây là dữ liệu hard code + chỉ `toast`).
 *   API không có trạng thái nháp nên không còn nút "Lưu nháp".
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
import { VersionedSubmissionReview } from './VersionedSubmissionReview'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Badge,
  Button,
  Card,
  CardContent,
  EditorialTabBar,
  Input,
  Label,
  Slider,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Textarea,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { useAiThoughtCoach } from '@/features/ai/data/useAi'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { useGradeSubmission, useSubmissions } from '@/features/treatment/data/useSubmissions'
import { generateRubric } from '@/features/treatment/domain/handoutEngine'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'

/**
 * @returns {import('react').ReactElement}
 */
export function SubmissionInbox({ exerciseIds, clientId } = {}) {
  const [tab, setTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(() =>
    new URLSearchParams(window.location.search).get('exerciseId'),
  )
  const [sessionFilter, setSessionFilter] = useState('')
  const {
    submissions: allSubmissions,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useSubmissions({
    clientId,
    status: tab === 'pending' ? 'submitted' : tab === 'graded' ? 'graded' : 'submitted,graded',
    search: search.trim() || undefined,
    sessionNumber: sessionFilter || undefined,
    ids: exerciseIds?.join(','),
  })
  const submissions = allSubmissions.filter(
    (s) => (!clientId || s.clientId === clientId) && (!exerciseIds || exerciseIds.includes(s.id)),
  )
  const gradeMutation = useGradeSubmission()
  const push = useToastStore((s) => s.push)

  const filtered = submissions.filter((s) => {
    if (tab === 'pending' && s.status !== 'pending') return false
    if (tab === 'graded' && s.status !== 'graded') return false
    if (sessionFilter && String(s.sessionNumber ?? '') !== sessionFilter) return false
    if (search && !`${s.client} ${s.title}`.toLowerCase().includes(search.toLowerCase()))
      return false
    return true
  })

  const selected = filtered.find((s) => s.id === selectedId) || filtered[0]

  /** Gửi điểm + nhận xét lên API; danh sách tự làm mới khi thành công. */
  const saveGrade = (submission, score, feedback) => {
    gradeMutation.mutate(
      { id: submission.id, score, feedback },
      {
        onSuccess: () => push('success', `Đã chấm ${score}/100 cho ${submission.client}`),
        onError: () => push('error', 'Không lưu được điểm. Vui lòng thử lại.'),
      },
    )
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-[var(--color-muted)]">
          Đang tải bài nộp...
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center text-[var(--color-muted)]">
          <p>Không tải được danh sách bài nộp.</p>
          <Button variant="outline" onClick={() => refetch()}>
            Thử lại
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      {/* Tabs + search */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
          <EditorialTabBar
            active={tab}
            onChange={setTab}
            tabs={[
              {
                id: 'pending',
                label: `Cần chấm · ${submissions.filter((s) => s.status === 'pending').length}`,
              },
              {
                id: 'graded',
                label: `Đã chấm · ${submissions.filter((s) => s.status === 'graded').length}`,
              },
              { id: 'all', label: `Tất cả · ${submissions.length}` },
            ]}
          />
          {exerciseIds === undefined && (
            <label className="text-sm">
              Buổi{' '}
              <Select
                value={sessionFilter || 'all'}
                onValueChange={(value) => setSessionFilter(value === 'all' ? '' : value)}
              >
                <SelectTrigger aria-label="Lọc theo buổi">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả buổi</SelectItem>
                  {[
                    ...new Set(
                      submissions
                        .map((item) => item.sessionNumber)
                        .filter((number) => number != null),
                    ),
                  ]
                    .sort((a, b) => a - b)
                    .map((number) => (
                      <SelectItem key={number} value={String(number)}>
                        Buổi {number}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </label>
          )}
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

      <div className="grid gap-4 2xl:grid-cols-[240px_minmax(0,1fr)]">
        {/* List */}
        <div className="cbt-stagger min-w-0 space-y-2">
          {filtered.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-[var(--color-muted)]">
                <Inbox className="mx-auto h-12 w-12 opacity-30" />
                <p className="mt-2">Không có bài cần chấm</p>
              </CardContent>
            </Card>
          ) : (
            <ScrollView
              label="Danh sách bài nộp"
              items={filtered}
              onLoadMore={fetchNextPage}
              hasMore={hasNextPage}
              isLoadingMore={isFetchingNextPage}
              renderPage={(rows) => (
                <div className="space-y-2">
                  {rows.map((s) => (
                    <Button
                      key={s.id}
                      variant="ghost"
                      aria-current={selected?.id === s.id}
                      onClick={() => setSelectedId(s.id)}
                      className={cn(
                        'h-auto w-full flex-col items-stretch rounded-2xl p-3 text-left font-normal whitespace-normal',
                        selected?.id === s.id
                          ? 'bg-brand-50 ring-1 ring-brand-200 hover:bg-brand-50'
                          : 'bg-white ring-1 ring-slate-900/[0.06] hover:bg-slate-50',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                          {s.client.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold">{s.client}</div>
                          <div className="truncate text-xs text-[var(--color-muted)]">
                            {s.title}
                          </div>
                        </div>
                        {s.status === 'pending' ? (
                          <Badge variant="warning">Mới</Badge>
                        ) : (
                          <Badge variant="success">{s.score}</Badge>
                        )}
                      </div>
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-[var(--color-muted)]">
                        <Clock className="h-3 w-3" />
                        {s.submittedAt ? formatDate(s.submittedAt) : '—'}
                      </div>
                    </Button>
                  ))}
                </div>
              )}
            />
          )}
          {hasNextPage && (
            <Button variant="outline" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
              Tải thêm bài nộp
            </Button>
          )}
        </div>

        {/* Detail — key bắt buộc để reset state khi đổi người (bug P0) */}
        <div className="min-w-0">
          {selected && (
            <nav aria-label="Chuyển bài nộp" className="mb-3 flex justify-between gap-2">
              <Button
                variant="outline"
                disabled={filtered.indexOf(selected) <= 0}
                onClick={() => setSelectedId(filtered[filtered.indexOf(selected) - 1].id)}
              >
                Bài trước
              </Button>
              <span className="text-sm">
                {filtered.indexOf(selected) + 1}/{filtered.length}
              </span>
              <Button
                variant="outline"
                disabled={filtered.indexOf(selected) >= filtered.length - 1}
                onClick={() => setSelectedId(filtered[filtered.indexOf(selected) + 1].id)}
              >
                Bài tiếp
              </Button>
            </nav>
          )}
          {selected ? (
            <VersionedSubmissionReview
              key={selected.id}
              exerciseId={selected.id}
              legacy={
                <SubmissionDetail
                  submission={selected}
                  onSave={saveGrade}
                  isSaving={gradeMutation.isPending}
                />
              }
            />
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
 * @param {function} props.onSave - (submission, score, feedback) => void
 * @param {boolean} [props.isSaving]
 */
function SubmissionDetail({ submission, onSave, isSaving = false }) {
  const push = useToastStore((s) => s.push)
  const [score, setScore] = useState(submission.score ?? 0)
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const aiThoughtCoach = useAiThoughtCoach()

  // Rubric chỉ có nghĩa khi bài nộp gắn với 1 handout cụ thể.
  const suggested =
    submission.formData && submission.handoutId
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
            // FE đã tự thử lại 1 lần (xem `withRetry` trong core/ai/aiClient.js)
            // nên tới đây là provider hỏng thật, không phải lỗi mạng thoáng qua.
            push('error', 'AI tạm thời không phản hồi — vui lòng bấm lại hoặc tự soạn nhận xét.')
            return
          }
          const draft =
            `${result.balancedThought}\n\n` +
            `Gợi ý thảo luận:\n${result.socraticQuestions.map((q) => `- ${q}`).join('\n')}\n\n` +
            `Distortion nhận diện: ${result.distortions.map((d) => d.type).join(', ')}.`
          setFeedback(draft)
          push('success', 'AI đã draft nhận xét. Vui lòng review trước khi gửi.')
        },
        onError: () =>
          push('error', 'AI tạm thời không phản hồi — vui lòng bấm lại hoặc tự soạn nhận xét.'),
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
              <Badge variant="info">
                {suggested.score}/{suggested.maxScore}
              </Badge>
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
                  <span className={c.filled ? '' : 'text-[var(--color-muted)]'}>{c.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Form data preview */}
        {submission.formData && (
          <div>
            <h3 className="mb-2 font-bold">Nội dung bài nộp</h3>
            <div className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-sm">
              {Object.entries(submission.formData)
                .filter(([key]) => key !== 'text' || !submission.formData.html)
                .map(([key, value]) => (
                  <div key={key} className="min-w-0">
                    {!['text', 'html'].includes(key) && (
                      <h4 className="mb-2 font-medium text-slate-600">{key}</h4>
                    )}
                    {typeof value === 'string' ? (
                      <div
                        className="article-content whitespace-pre-wrap break-words"
                        dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(value) }}
                      />
                    ) : (
                      <pre className="whitespace-pre-wrap break-words font-sans">
                        {JSON.stringify(value, null, 2)}
                      </pre>
                    )}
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
                <Slider
                  id={`score-${submission.id}`}
                  aria-label="Điểm"
                  min={0}
                  max={100}
                  step={1}
                  value={[score]}
                  onValueChange={([v]) => setScore(v)}
                  className="flex-1"
                />
                <span className="w-12 text-right text-2xl font-bold text-brand-700">{score}</span>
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
            variant="brand"
            disabled={isSaving}
            onClick={() => onSave?.(submission, score, feedback)}
          >
            <Save className="h-4 w-4" /> {isSaving ? 'Đang lưu...' : 'Gửi điểm & phản hồi'}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
