import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { SubmissionFiles } from './SubmissionFiles'
import { SubmissionHistory } from './SubmissionHistory'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { RichTextEditor } from '@/features/articles/ui/editor/RichTextEditor'

export function LessonWorksheet({ exercise }) {
  const [answer, setAnswer] = useState(() => {
    if (typeof exercise.answer === 'string') {
      try {
        const saved = JSON.parse(exercise.answer)
        return saved?.html || saved?.text || ''
      } catch {
        return ''
      }
    }
    return exercise.answer?.html || exercise.answer?.text || ''
  })
  const cache = useQueryClient()
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const workKey = ['exercise-work', exercise.id]
  const work = useQuery({
    queryKey: workKey,
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`),
  })
  const latest = work.data?.versions?.[0]
  const revision = latest?.review?.action === 'revision'
  const latestFiles = (latest?.answer?.attachments || [])
    .map((item) => work.data?.files?.find((f) => f.id === item.id))
    .filter(Boolean)
  const submit = useMutation({
    mutationFn: () =>
      apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`, {
        method: 'POST',
        body: {
          html: sanitizeArticleHtml(answer),
          text: new DOMParser().parseFromString(sanitizeArticleHtml(answer), 'text/html').body
            .textContent,
          attachments: files.map((file) => ({ id: file.id })),
        },
      }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: workKey })
      cache.invalidateQueries({ queryKey: ['exercises'] })
      cache.invalidateQueries({ queryKey: ['learning'] })
      cache.invalidateQueries({ queryKey: ['homework'] })
    },
  })
  const [openedAt] = useState(() => Date.now())
  const closed =
    exercise.allowLateSubmission === false &&
    exercise.dueDate &&
    openedAt > new Date(`${exercise.dueDate}T23:59:59.999+07:00`).getTime()
  const submitted =
    !revision && (['submitted', 'graded'].includes(exercise.status) || submit.isSuccess)
  return (
    <section className="cbt-surface space-y-4 p-6">
      <h3 className="font-semibold">{exercise.title}</h3>
      {exercise.description && (
        <p className="whitespace-pre-wrap text-sm text-slate-600">{exercise.description}</p>
      )}
      {exercise.dueDate && <p className="text-sm text-slate-500">Hạn nộp: {exercise.dueDate}</p>}
      <div className="space-y-2">
        <h4 className="text-sm font-medium">Nội dung bài làm</h4>
        {submitted || closed || submit.isPending ? (
          <div
            className="article-content whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-5"
            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(answer) }}
          />
        ) : (
          <RichTextEditor
            value={answer}
            onChange={setAnswer}
            ariaLabel="Nội dung bài làm"
            placeholder="Viết bài làm của bạn…"
            maxLength={50000}
          />
        )}
      </div>
      {work.error && <p role="alert">Không tải được lịch sử bài nộp. Vui lòng thử lại.</p>}
      {revision && (
        <p className="text-amber-700">Tham vấn viên yêu cầu sửa: {latest.review.feedback}</p>
      )}
      <SubmissionFiles
        exerciseId={exercise.id}
        files={submitted ? latestFiles : files}
        onChange={setFiles}
        readOnly={submitted || closed}
        onBusy={setUploading}
      />
      {latest?.review?.action === 'publish' && (
        <div className="rounded-lg bg-brand-50 p-4">
          <p>Điểm bài thực hành: {latest.review.score}/100</p>
          <p>{latest.review.feedback}</p>
          {latest.review.comments?.map((comment, index) => (
            <p key={index}>
              {comment.location}: {comment.text}
            </p>
          ))}
        </div>
      )}
      {work.data?.versions?.length > 0 && (
        <SubmissionHistory
          exerciseId={exercise.id}
          versions={work.data.versions}
          files={work.data.files || []}
          rubric={work.data.rubric || []}
        />
      )}
      {submitted ? (
        <p role="status" className="text-sm text-emerald-700">
          Đã nộp bài
        </p>
      ) : (
        <Button
          variant="brand"
          disabled={
            (!new DOMParser()
              .parseFromString(sanitizeArticleHtml(answer), 'text/html')
              .body.textContent.trim() &&
              !files.length) ||
            uploading ||
            work.isLoading ||
            !!work.error ||
            closed ||
            submit.isPending
          }
          onClick={() => submit.mutate()}
        >
          {submit.isPending ? 'Đang nộp…' : 'Nộp bài tập'}
        </Button>
      )}
      {closed && !submitted && (
        <p role="status" className="text-sm text-amber-700">
          Đã hết hạn nộp bài. Không cho phép nộp trễ.
        </p>
      )}
      {submit.isError && (
        <p role="alert" className="text-sm text-red-600">
          {submit.error.message}
        </p>
      )}
      {!submitted && !closed && (
        <ContextAssistant
          capability="worksheet"
          resourceId={exercise.id}
          title="Gợi mở từng bước cùng AI"
        />
      )}
      {exercise.gradeFeedback && (
        <p className="text-sm text-slate-600">Nhận xét: {exercise.gradeFeedback}</p>
      )}
    </section>
  )
}
