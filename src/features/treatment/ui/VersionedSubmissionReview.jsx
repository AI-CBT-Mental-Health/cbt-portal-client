import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'

import {
  Alert,
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { withoutBookPages } from '@/features/curricula/domain/bookDisplay'
import { answersFromWorksheetRows } from '@/features/curricula/domain/worksheetAssignment'
import { PrivateFileViewer } from '@/features/curricula/ui/SubmissionFiles'
import { WorksheetForm } from '@/features/curricula/ui/WorksheetForm'

/** Thông điệp thành công theo hành động chấm bài đã chọn. */
const SAVED_MESSAGE = {
  draft: 'Đã lưu nháp kết quả.',
  publish: 'Đã công bố kết quả.',
  revision: 'Đã gửi yêu cầu nộp lại bài.',
}

function formatDateTime(value) {
  return new Date(value).toLocaleString('vi-VN')
}

/**
 * Xem và chấm bài thực hành theo từng phiên bản nộp.
 *
 * - Chỉ phiên bản mới nhất chưa được công bố mới sửa được; các phiên bản cũ
 *   hiển thị ở chế độ chỉ đọc kèm kết quả đã chấm.
 * - Đổi phiên bản remount `ReviewEditor` (`key`) để điểm/nhận xét/tiêu chí
 *   reset theo đúng phiên bản đang mở.
 * - Khi bài tập chưa có phiên bản nào, rơi về giao diện chấm bài cũ (`legacy`).
 */
export function VersionedSubmissionReview({ exerciseId, legacy }) {
  const work = useQuery({
    queryKey: ['exercise-work', exerciseId],
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exerciseId)}/work`),
  })
  const [version, setVersion] = useState(null)
  if (work.isLoading)
    return (
      <p role="status" className="p-4 text-sm text-[var(--color-muted)]">
        Đang tải phiên bản bài làm…
      </p>
    )
  if (work.error)
    return (
      <Alert variant="error" className="flex flex-wrap items-center gap-3">
        <span>Không tải được bài làm.</span>
        <Button variant="outline" size="sm" onClick={() => work.refetch()}>
          Thử lại
        </Button>
      </Alert>
    )
  if (!work.data?.versions?.length) return legacy || null
  const versions = work.data.versions
  const latest = versions.reduce((a, b) => (b.version > a.version ? b : a))
  const current = versions.find((v) => v.version === version) || latest
  return (
    <section
      aria-label="Bài thực hành theo phiên bản"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-4"
    >
      <h3 className="font-semibold">Bài thực hành · xem và chấm theo phiên bản</h3>
      {work.data.assignment && (
        <section
          aria-label="Đề bài đã giao"
          className="space-y-2 rounded-xl border border-brand-200 bg-brand-50 p-4"
        >
          <h4 className="font-semibold">{withoutBookPages(work.data.assignment.title)}</h4>
          <div
            className="article-content whitespace-pre-wrap text-sm"
            dangerouslySetInnerHTML={{
              __html: withoutBookPages(
                sanitizeArticleHtml(
                  work.data.assignment.description || 'Chưa có hướng dẫn bổ sung.',
                ),
              ),
            }}
          />
          {work.data.assignment.dueDate && (
            <p className="text-sm">Hạn nộp: {formatDateTime(work.data.assignment.dueDate)}</p>
          )}
        </section>
      )}
      <div className="flex items-center gap-2">
        <Label htmlFor="review-version">Lần nộp</Label>
        <Select
          value={String(current.version)}
          onValueChange={(value) => setVersion(Number(value))}
        >
          <SelectTrigger id="review-version" aria-label="Lần nộp" className="w-full max-w-md">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {versions.map((v) => (
              <SelectItem key={v.id} value={String(v.version)}>
                {`Lần ${v.version} · ${formatDateTime(v.submittedAt)}`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <ReviewEditor
        key={`${exerciseId}-${current.id}`}
        exerciseId={exerciseId}
        version={current}
        rubric={work.data.rubric}
        files={work.data.files}
        worksheetSnapshot={work.data.assignment?.worksheetSnapshot ?? null}
        readOnly={
          current.id !== latest.id || (!!current.review && current.review.action !== 'draft')
        }
      />
    </section>
  )
}

function ReviewEditor({
  exerciseId,
  version,
  rubric = [],
  files = [],
  worksheetSnapshot = null,
  readOnly,
}) {
  const cache = useQueryClient()
  const uid = useId()
  const answer = version.answer ?? {}
  const [score, setScore] = useState(version.review?.score || 0)
  const [feedback, setFeedback] = useState(version.review?.feedback || '')
  const [criteria, setCriteria] = useState(
    version.review?.criteria || rubric.map((c) => ({ id: c.id, score: 0 })),
  )
  const [comments, setComments] = useState(version.review?.comments || [])
  const attached = (answer.attachments || [])
    .map((item) => files.find((f) => f.id === item.id))
    .filter(Boolean)
  const [fileId, setFileId] = useState(attached[0]?.id || '')
  const [location, setLocation] = useState('')
  const [comment, setComment] = useState('')
  const selected = attached.find((file) => file.id === fileId)
  const save = useMutation({
    mutationFn: (action) =>
      apiFetch(`/exercises/${encodeURIComponent(exerciseId)}/work/review`, {
        method: 'POST',
        body: { version: version.version, action, score, feedback, criteria, comments },
      }),
    onSuccess: (_result, action) =>
      Promise.all(
        [
          ['exercise-work', exerciseId],
          ['submissions'],
          ['learning'],
          ['homework'],
          ['exercises'],
        ].map((queryKey) => cache.invalidateQueries({ queryKey })),
      ).then(() => {
        notify.success(SAVED_MESSAGE[action] ?? SAVED_MESSAGE.draft)
      }),
    onError: (error) => {
      notify.error(error?.message || 'Không lưu được kết quả. Vui lòng thử lại.')
    },
  })
  const maxTotal = rubric.reduce((sum, c) => sum + c.maxScore, 0)
  const total = maxTotal
    ? Math.round((criteria.reduce((sum, c) => sum + c.score, 0) / maxTotal) * 100)
    : score
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-3">
        <div
          className="article-content whitespace-pre-wrap"
          dangerouslySetInnerHTML={{
            __html: sanitizeArticleHtml(answer.html || answer.text || ''),
          }}
        />
        {/* Bài nộp dạng bảng: tham vấn viên phải thấy đúng bảng thân chủ đã
            điền, không phải HTML rỗng. Snapshot lấy từ assignment để bảng
            khớp cấu trúc lúc giao (kể cả dòng/cột đã thêm). */}
        {worksheetSnapshot && answer.worksheetRows?.length ? (
          <WorksheetForm
            snapshot={worksheetSnapshot}
            answers={answersFromWorksheetRows(worksheetSnapshot, answer.worksheetRows)}
            onChange={() => {}}
            readOnly
          />
        ) : null}
        {attached.length > 0 && (
          <div className="space-y-1">
            <Label htmlFor={`${uid}-attachment`}>Tệp bài làm</Label>
            <Select value={fileId} onValueChange={setFileId}>
              <SelectTrigger id={`${uid}-attachment`} aria-label="Tệp bài làm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {attached.map((file) => (
                  <SelectItem key={file.id} value={file.id}>
                    {file.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        {selected && (
          <PrivateFileViewer
            key={selected.id}
            exerciseId={exerciseId}
            file={selected}
            onPosition={(seconds) =>
              setLocation(
                `Thời gian ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
              )
            }
          />
        )}
        <ul className="space-y-2 text-sm">
          {comments.map((c, index) => (
            <li key={index} className="rounded bg-slate-50 p-3">
              {files.find((f) => f.id === c.fileId)?.name} · {c.location}: {c.text}
            </li>
          ))}
        </ul>
        {!readOnly && selected && (
          <div className="space-y-2">
            <Input
              aria-label="Vị trí phản hồi"
              placeholder="Trang, slide, sheet/ô hoặc mốc thời gian"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <Textarea
              aria-label="Phản hồi tại vị trí"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
            <Button
              variant="outline"
              disabled={!comment.trim() || !location.trim()}
              onClick={() => {
                setComments((prev) => [...prev, { fileId, location, text: comment }])
                setComment('')
              }}
            >
              Thêm phản hồi
            </Button>
          </div>
        )}
      </div>
      <div className="space-y-4">
        <p className="text-sm text-slate-500">
          Điểm đánh giá bài thực hành; không thể hiện mức hồi phục lâm sàng.
        </p>
        {readOnly && (
          <Alert
            variant={
              version.review?.action === 'publish'
                ? 'success'
                : version.review?.action === 'revision'
                  ? 'warning'
                  : 'warning'
            }
          >
            {version.review?.action === 'publish'
              ? `Đã công bố · ${version.review?.score ?? 0}/100`
              : version.review?.action === 'revision'
                ? 'Đã yêu cầu nộp lại · chờ thân chủ gửi bài mới.'
                : 'Phiên bản cũ · chỉ xem, không sửa được.'}
          </Alert>
        )}
        {rubric.length ? (
          rubric.map((criterion) => (
            <div key={criterion.id} className="space-y-1">
              <Label htmlFor={`${uid}-criterion-${criterion.id}`}>
                {criterion.label} / {criterion.maxScore}
              </Label>
              <Input
                id={`${uid}-criterion-${criterion.id}`}
                type="number"
                min="0"
                max={criterion.maxScore}
                disabled={readOnly}
                value={criteria.find((c) => c.id === criterion.id)?.score || 0}
                onChange={(e) => {
                  const next = Number(e.target.value)
                  if (Number.isNaN(next)) return
                  setCriteria((prev) =>
                    prev.map((c) =>
                      c.id === criterion.id
                        ? { ...c, score: Math.max(0, Math.min(criterion.maxScore, next)) }
                        : c,
                    ),
                  )
                }}
              />
            </div>
          ))
        ) : (
          <div className="space-y-1">
            <Label htmlFor={`${uid}-total-score`}>Điểm (0–100)</Label>
            <Input
              id={`${uid}-total-score`}
              type="number"
              min="0"
              max="100"
              disabled={readOnly}
              value={score}
              onChange={(e) => {
                const next = Number(e.target.value)
                if (Number.isNaN(next)) return
                setScore(Math.max(0, Math.min(100, next)))
              }}
            />
          </div>
        )}
        <p className="font-semibold">Tổng: {total}/100</p>
        <div className="space-y-1">
          <Label htmlFor={`${uid}-feedback`}>Nhận xét chung</Label>
          <Textarea
            id={`${uid}-feedback`}
            value={feedback}
            maxLength={2000}
            disabled={readOnly}
            placeholder="Nhận xét dành cho thân chủ..."
            onChange={(e) => setFeedback(e.target.value)}
          />
        </div>
        {!readOnly && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={save.isPending}
                onClick={() => save.mutate('draft')}
              >
                Lưu nháp
              </Button>
              <Button disabled={save.isPending} onClick={() => save.mutate('publish')}>
                Công bố kết quả
              </Button>
              <Button
                variant="outline"
                disabled={save.isPending || !feedback.trim()}
                onClick={() => save.mutate('revision')}
              >
                Yêu cầu nộp lại
              </Button>
            </div>
            {!feedback.trim() && (
              <p className="text-xs text-[var(--color-muted)]">
                Nêu rõ lý do cần nộp lại (lạc đề, thiếu cột, chưa đúng yêu cầu…) trong ô “Nhận xét
                chung” — thân chủ sẽ thấy đúng nội dung này kèm yêu cầu nộp lại.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
