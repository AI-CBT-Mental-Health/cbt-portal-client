import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { Button, Input, Textarea } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { PrivateFileViewer } from '@/features/curricula/ui/SubmissionFiles'

/** Thông điệp thành công theo hành động chấm bài đã chọn. */
const SAVED_MESSAGE = {
  draft: 'Đã lưu nháp kết quả.',
  publish: 'Đã công bố kết quả.',
  revision: 'Đã gửi yêu cầu sửa.',
}

export function VersionedSubmissionReview({ exerciseId, legacy }) {
  const work = useQuery({
    queryKey: ['exercise-work', exerciseId],
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exerciseId)}/work`),
  })
  const [version, setVersion] = useState(null)
  if (work.isLoading) return <p role="status">Đang tải phiên bản bài làm…</p>
  if (work.error)
    return (
      <p role="alert">
        Không tải được bài làm. <Button onClick={() => work.refetch()}>Thử lại</Button>
      </p>
    )
  if (!work.data?.versions?.length) return legacy || null
  const current = work.data.versions.find((v) => v.version === version) || work.data.versions[0]
  return (
    <section className="mb-5 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="font-semibold">Bài thực hành · xem và chấm theo phiên bản</h3>
      {work.data.assignment && (
        <section
          aria-label="Đề bài đã giao"
          className="space-y-2 rounded-xl border border-brand-200 bg-brand-50 p-4"
        >
          <h4 className="font-semibold">{work.data.assignment.title}</h4>
          <div
            className="article-content whitespace-pre-wrap text-sm"
            dangerouslySetInnerHTML={{
              __html: sanitizeArticleHtml(
                work.data.assignment.description || 'Chưa có hướng dẫn bổ sung.',
              ),
            }}
          />
          {work.data.assignment.dueDate && (
            <p className="text-sm">
              Hạn nộp: {new Date(work.data.assignment.dueDate).toLocaleString('vi-VN')}
            </p>
          )}
        </section>
      )}
      <label className="block text-sm">
        Lần nộp{' '}
        <select
          className="ml-2 rounded border p-2"
          value={current.version}
          onChange={(e) => setVersion(Number(e.target.value))}
        >
          {work.data.versions.map((v) => (
            <option key={v.id} value={v.version}>
              Lần {v.version} · {new Date(v.submittedAt).toLocaleString('vi-VN')}
            </option>
          ))}
        </select>
      </label>
      <ReviewEditor
        key={`${exerciseId}-${current.id}`}
        exerciseId={exerciseId}
        version={current}
        rubric={work.data.rubric}
        files={work.data.files}
        readOnly={
          current.id !== work.data.versions[0].id ||
          (!!current.review && current.review.action !== 'draft')
        }
      />
    </section>
  )
}

function ReviewEditor({ exerciseId, version, rubric, files, readOnly }) {
  const cache = useQueryClient()
  const [score, setScore] = useState(version.review?.score || 0)
  const [feedback, setFeedback] = useState(version.review?.feedback || '')
  const [criteria, setCriteria] = useState(
    version.review?.criteria || rubric.map((c) => ({ id: c.id, score: 0 })),
  )
  const [comments, setComments] = useState(version.review?.comments || [])
  const attached = (version.answer.attachments || [])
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
  const total = rubric.length
    ? Math.round(
        (criteria.reduce((sum, c) => sum + c.score, 0) /
          rubric.reduce((sum, c) => sum + c.maxScore, 0)) *
          100,
      )
    : score
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-3">
        <div
          className="article-content whitespace-pre-wrap"
          dangerouslySetInnerHTML={{
            __html: sanitizeArticleHtml(version.answer.html || version.answer.text || ''),
          }}
        />
        {attached.length > 0 && (
          <label className="block text-sm">
            Tệp bài làm{' '}
            <select
              className="mt-1 block w-full rounded border p-2"
              value={fileId}
              onChange={(e) => setFileId(e.target.value)}
            >
              {attached.map((file) => (
                <option key={file.id} value={file.id}>
                  {file.name}
                </option>
              ))}
            </select>
          </label>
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
                setComments([...comments, { fileId, location, text: comment }])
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
        {rubric.length ? (
          rubric.map((criterion) => (
            <label
              key={criterion.id}
              htmlFor={`criterion-${criterion.id}`}
              className="block text-sm"
            >
              {criterion.label} / {criterion.maxScore}
              <Input
                id={`criterion-${criterion.id}`}
                type="number"
                min="0"
                max={criterion.maxScore}
                disabled={readOnly}
                value={criteria.find((c) => c.id === criterion.id)?.score || 0}
                onChange={(e) =>
                  setCriteria(
                    criteria.map((c) =>
                      c.id === criterion.id
                        ? {
                            ...c,
                            score: Math.max(
                              0,
                              Math.min(criterion.maxScore, Number(e.target.value)),
                            ),
                          }
                        : c,
                    ),
                  )
                }
              />
            </label>
          ))
        ) : (
          <label htmlFor="review-total-score" className="block text-sm">
            Điểm (0–100)
            <Input
              id="review-total-score"
              type="number"
              min="0"
              max="100"
              disabled={readOnly}
              value={score}
              onChange={(e) => setScore(Math.max(0, Math.min(100, Number(e.target.value))))}
            />
          </label>
        )}
        <p className="font-semibold">Tổng: {total}/100</p>
        <label htmlFor="review-feedback" className="block text-sm">
          Nhận xét chung
          <Textarea
            id="review-feedback"
            value={feedback}
            maxLength={2000}
            disabled={readOnly}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </label>
        {!readOnly && (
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
              Yêu cầu sửa
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
