/**
 * @file SubmissionInbox.jsx — hộp thư chấm bài tập (handout).
 *
 * Tách khỏi `TherapistNotesPage` để mỗi tab nằm trong 1 file riêng.
 *
 * BUG ĐÃ SỬA (P0 — "điểm dính giữa 2 người"):
 * - `VersionedSubmissionReview` được render với `key={selected.id}` để React
 *   remount khi đổi bài nộp. Không có key, `useState(submission.score)` chỉ
 *   chạy 1 lần → điểm đã chấm của người A hiện sang người B.
 * - Danh sách lấy từ API (`useSubmissions`), nút "Gửi điểm" gọi
 *   `POST /exercises/:id/grade`. API không có trạng thái nháp nên không có
 *   nút "Lưu nháp".
 *
 * Bố cục: master–detail responsive từ `lg` (bỏ breakpoint `2xl` cứng), danh
 * sách chảy theo trang — không lồng thêm một khung cuộn có snap bên trong
 * một trang đã cuộn.
 */

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Inbox,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import { useState } from 'react'

import { VersionedSubmissionReview } from './VersionedSubmissionReview'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  ConfirmDialog,
  Input,
  Label,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { formatDate } from '@/core/format'
import { useAiThoughtCoach } from '@/features/ai/data/useAi'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import {
  useGradeSubmission,
  useRequestResubmission,
  useSubmissions,
} from '@/features/treatment/data/useSubmissions'
import { generateRubric } from '@/features/treatment/domain/handoutEngine'
import { cn } from '@/lib/utils'

const TAB_LABELS = {
  pending: 'Cần chấm',
  graded: 'Đã chấm',
  all: 'Tất cả',
}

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
  const filtered = submissions.filter((s) => {
    if (tab === 'pending' && s.status !== 'pending') return false
    if (tab === 'graded' && s.status !== 'graded') return false
    if (sessionFilter && String(s.sessionNumber ?? '') !== sessionFilter) return false
    if (search && !`${s.client} ${s.title}`.toLowerCase().includes(search.toLowerCase()))
      return false
    return true
  })

  const selected = filtered.find((s) => s.id === selectedId) || filtered[0]
  const selectedIndex = selected ? filtered.indexOf(selected) : -1

  /** Gửi điểm + nhận xét lên API; danh sách tự làm mới khi thành công. */
  const saveGrade = (submission, score, feedback) => {
    gradeMutation.mutate(
      { id: submission.id, score, feedback },
      {
        onSuccess: () => notify.success(`Đã chấm ${score}/100 cho ${submission.client}`),
        onError: () => notify.error('Không lưu được điểm. Vui lòng thử lại.'),
      },
    )
  }

  if (isLoading && allSubmissions.length === 0) {
    return (
      <Card>
        <CardContent role="status" className="p-8 text-center text-[var(--color-muted)]">
          Đang tải bài nộp...
        </CardContent>
      </Card>
    )
  }

  if (isError) {
    return (
      <Alert variant="error" className="flex flex-wrap items-center justify-between gap-3">
        <span>Không tải được danh sách bài nộp.</span>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Thử lại
        </Button>
      </Alert>
    )
  }

  const sessionNumbers = [
    ...new Set(submissions.map((item) => item.sessionNumber).filter((number) => number != null)),
  ].sort((a, b) => a - b)

  const detail = selected && (
    <div className="min-w-0 space-y-3">
      {selected && (
        <nav aria-label="Chuyển bài nộp" className="flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={selectedIndex <= 0}
            onClick={() => setSelectedId(filtered[selectedIndex - 1].id)}
          >
            Bài trước
          </Button>
          <span className="text-sm text-[var(--color-muted)]">
            {selectedIndex + 1}/{filtered.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={selectedIndex >= filtered.length - 1}
            onClick={() => setSelectedId(filtered[selectedIndex + 1].id)}
          >
            Bài tiếp
          </Button>
        </nav>
      )}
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
    </div>
  )

  const list = (
    <div className="min-w-0 space-y-2">
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-[var(--color-muted)]">
            <Inbox className="mx-auto h-12 w-12 opacity-30" aria-hidden="true" />
            <p role="status" className="mt-2">
              Không có bài cần chấm
            </p>
          </CardContent>
        </Card>
      ) : (
        <ul role="list" aria-label="Danh sách bài nộp" className="cbt-stagger space-y-2">
          {filtered.map((s) => {
            const isSelected = selected?.id === s.id
            return (
              <li key={s.id}>
                <Button
                  variant="ghost"
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => setSelectedId(s.id)}
                  className={cn(
                    'h-auto w-full flex-col items-stretch rounded-2xl p-3 text-left font-normal whitespace-normal',
                    isSelected
                      ? 'bg-brand-50 ring-1 ring-brand-200 hover:bg-brand-50'
                      : 'bg-white ring-1 ring-slate-900/[0.06] hover:bg-slate-50',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700"
                      aria-hidden="true"
                    >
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
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {s.submittedAt ? formatDate(s.submittedAt) : '—'}
                  </div>
                </Button>
              </li>
            )
          })}
        </ul>
      )}
      {hasNextPage && (
        <Button variant="outline" disabled={isFetchingNextPage} onClick={() => fetchNextPage()}>
          Tải thêm bài nộp
        </Button>
      )}
    </div>
  )

  const layout = (
    <div
      className={cn(
        'grid items-start gap-4',
        filtered.length > 0 && 'xl:grid-cols-[220px_minmax(0,1fr)]',
      )}
    >
      {list}
      {filtered.length > 0 && detail}
    </div>
  )

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 p-3">
          <TabsList aria-label="Lọc bài nộp">
            {Object.entries(TAB_LABELS).map(([id, label]) => {
              const count =
                id === 'all'
                  ? submissions.length
                  : submissions.filter((s) => s.status === id).length
              return (
                <TabsTrigger key={id} value={id}>
                  {`${label} · ${count}`}
                </TabsTrigger>
              )
            })}
          </TabsList>
          {exerciseIds === undefined && (
            <div className="flex items-center gap-2">
              <Label htmlFor="submission-session-filter" className="shrink-0">
                Lọc buổi
              </Label>
              <Select
                value={sessionFilter || 'all'}
                onValueChange={(value) => setSessionFilter(value === 'all' ? '' : value)}
              >
                <SelectTrigger
                  id="submission-session-filter"
                  aria-label="Lọc theo buổi"
                  className="w-40"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tất cả buổi</SelectItem>
                  {sessionNumbers.map((number) => (
                    <SelectItem key={number} value={String(number)}>
                      Buổi {number}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="relative min-w-[200px] max-w-xs flex-1">
            <Search
              aria-hidden="true"
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
            />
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
      <TabsContent value={tab} className="mt-0">
        {layout}
      </TabsContent>
    </Tabs>
  )
}

/**
 * @param {object} props
 * @param {object} props.submission
 * @param {function} props.onSave - (submission, score, feedback) => void
 * @param {boolean} [props.isSaving]
 */
export function SubmissionDetail({ submission, onSave, isSaving = false }) {
  const [score, setScore] = useState(submission.score ?? 0)
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const aiThoughtCoach = useAiThoughtCoach()
  const requestResubmission = useRequestResubmission()
  const [confirmResubmission, setConfirmResubmission] = useState(false)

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
      notify.warning('Cần có automaticThought để AI draft nhận xét.')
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
            notify.error('AI tạm thời không phản hồi — vui lòng bấm lại hoặc tự soạn nhận xét.')
            return
          }
          const draft =
            `${result.balancedThought}\n\n` +
            `Gợi ý thảo luận:\n${result.socraticQuestions.map((q) => `- ${q}`).join('\n')}\n\n` +
            `Distortion nhận diện: ${result.distortions.map((d) => d.type).join(', ')}.`
          setFeedback(draft)
          notify.success('AI đã draft nhận xét. Vui lòng review trước khi gửi.')
        },
        onError: () =>
          notify.error('AI tạm thời không phản hồi — vui lòng bấm lại hoặc tự soạn nhận xét.'),
      },
    )
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        {/* Header */}
        <div className="flex items-center gap-3 rounded-lg bg-brand-50 p-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-eduwell text-white"
            aria-hidden="true"
          >
            <UserIcon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold">{submission.client}</div>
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
                <Sparkles className="h-4 w-4" aria-hidden="true" />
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
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3 w-3 text-amber-500" aria-hidden="true" />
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
          <div className="space-y-2">
            <Label htmlFor={`score-${submission.id}`}>
              Điểm (0-100){' '}
              <span aria-hidden="true" className="text-rose-600">
                *
              </span>
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id={`score-${submission.id}`}
                type="number"
                inputMode="numeric"
                min={0}
                max={100}
                aria-required="true"
                value={score}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (Number.isNaN(next)) return
                  setScore(Math.max(0, Math.min(100, next)))
                }}
                className="w-24"
              />
              <span className="text-sm text-[var(--color-muted)]">
                Thang điểm 0–100, dùng cho toàn bài nộp.
              </span>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor={`feedback-${submission.id}`}>Nhận xét cho thân chủ</Label>
              <Button
                variant="outline"
                size="sm"
                onClick={draftAIFeedback}
                disabled={aiThoughtCoach.isPending}
              >
                <Sparkles className="mr-1 h-3 w-3" aria-hidden="true" />
                {aiThoughtCoach.isPending ? 'AI đang soạn...' : 'AI draft nhận xét'}
              </Button>
            </div>
            <Textarea
              id={`feedback-${submission.id}`}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="Nhận xét chi tiết..."
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t pt-3">
          <Button
            variant="outline"
            disabled={isSaving || requestResubmission.isPending || !feedback.trim()}
            onClick={() => setConfirmResubmission(true)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Yêu cầu nộp lại
          </Button>
          <Button
            variant="brand"
            disabled={isSaving}
            onClick={() => onSave?.(submission, score, feedback)}
          >
            <Save className="h-4 w-4" aria-hidden="true" />{' '}
            {isSaving ? 'Đang lưu...' : 'Gửi điểm & phản hồi'}
          </Button>
        </div>
        {!feedback.trim() && (
          <p className="text-xs text-[var(--color-muted)]">
            Nêu rõ lý do cần nộp lại (lạc đề, thiếu nội dung…) trong ô nhận xét — thân chủ sẽ thấy
            đúng nội dung này.
          </p>
        )}

        <ConfirmDialog
          open={confirmResubmission}
          title="Yêu cầu thân chủ nộp lại bài"
          description={`${submission.client} sẽ nhận yêu cầu nộp lại kèm lý do bên dưới. Bài nộp hiện tại vẫn được giữ trong lịch sử.`}
          hint={feedback}
          confirmLabel="Gửi yêu cầu nộp lại"
          pendingLabel="Đang gửi…"
          pending={requestResubmission.isPending}
          onCancel={() => setConfirmResubmission(false)}
          onConfirm={() => {
            requestResubmission.mutate(
              { id: submission.id, feedback },
              {
                onSuccess: () => {
                  setConfirmResubmission(false)
                  notify.success(`Đã yêu cầu ${submission.client} nộp lại bài.`)
                },
                onError: () =>
                  notify.error('Không gửi được yêu cầu nộp lại. Vui lòng thử lại.'),
              },
            )
          }}
        />
      </CardContent>
    </Card>
  )
}
