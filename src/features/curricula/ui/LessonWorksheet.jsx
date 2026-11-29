import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, FileText, Send } from 'lucide-react'
import { useState } from 'react'

import { AssignmentMaterials } from './AssignmentMaterials'
import { SubmissionFiles } from './SubmissionFiles'
import { SubmissionHistory } from './SubmissionHistory'

import { Button } from '@/components/ui'
import { formatDate } from '@/core/format'
import { apiFetch } from '@/core/http/httpClient'

export function LessonWorksheet({ exercise }) {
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
    .map((item) => work.data?.files?.find((file) => file.id === item.id))
    .filter(Boolean)
  const submit = useMutation({
    mutationFn: () =>
      apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`, {
        method: 'POST',
        body: { attachments: files.map((file) => ({ id: file.id })) },
      }),
    onSuccess: () => {
      for (const queryKey of [workKey, ['exercises'], ['learning'], ['homework']])
        cache.invalidateQueries({ queryKey })
    },
  })
  const [openedAt] = useState(() => Date.now())
  const closed =
    exercise.allowLateSubmission === false &&
    exercise.dueDate &&
    openedAt > new Date(`${exercise.dueDate.slice(0, 10)}T23:59:59.999+07:00`).getTime()
  const submitted =
    !revision && (['submitted', 'graded'].includes(exercise.status) || submit.isSuccess)
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <header className="border-b border-slate-200 px-6 py-7 sm:px-8">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700">
          <FileText size={16} /> Bài tập nộp tệp
        </p>
        <h3 className="mt-3 text-2xl font-semibold text-slate-900">{exercise.title}</h3>
        <p className="mt-3 text-sm text-slate-500">
          {exercise.dueDate
            ? `Hạn nộp: ${formatDate(exercise.dueDate)} · 23:59 (giờ Việt Nam)`
            : 'Không giới hạn hạn nộp'}
        </p>
      </header>
      <div className="space-y-8 p-6 sm:p-8">
        <section aria-label="Hướng dẫn làm bài">
          <h4 className="text-base font-semibold">1. Đọc hướng dẫn</h4>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
            {exercise.description ||
              'Thực hiện bài tập theo hướng dẫn trong buổi trị liệu. Lưu kết quả thành tài liệu, ảnh hoặc video rồi tải lên bên dưới. Nếu chưa rõ yêu cầu, hãy nhắn tham vấn viên trước khi làm.'}
          </p>
        </section>
        <AssignmentMaterials materials={exercise.materials || []} />
        {work.error && <p role="alert">Không tải được bài nộp. Vui lòng thử lại.</p>}
        {revision && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <strong>Cần chỉnh sửa bài làm</strong>
            <p className="mt-2">{latest.review.feedback}</p>
            <p className="mt-2">
              Tải bản đã sửa lên và nộp lại. Bài nộp trước vẫn được lưu trong lịch sử.
            </p>
          </div>
        )}
        <section aria-label="Tải bài làm">
          <h4 className="mb-4 text-base font-semibold">
            2. {submitted ? 'Tệp đã nộp' : 'Thêm tệp bài làm'}
          </h4>
          <SubmissionFiles
            exerciseId={exercise.id}
            files={submitted ? latestFiles : files}
            onChange={setFiles}
            readOnly={submitted || closed || submit.isPending}
            onBusy={setUploading}
          />
        </section>
        <section className="border-t border-slate-200 pt-6" aria-label="Nộp bài">
          {submitted ? (
            <p role="status" className="flex items-center gap-2 font-medium text-emerald-700">
              <CheckCircle2 size={20} /> Đã nộp bài.{' '}
              {latest?.review?.action === 'publish'
                ? 'Bạn có thể xem phản hồi bên dưới.'
                : 'Tham vấn viên sẽ xem và gửi phản hồi cho bạn.'}
            </p>
          ) : (
            <>
              <h4 className="font-semibold">3. Kiểm tra và gửi bài</h4>
              <p className="mb-4 mt-2 text-sm text-slate-500">
                Kiểm tra đúng tệp trước khi gửi. Tệp của bạn chỉ được chia sẻ với người có quyền phụ
                trách bài tập.
              </p>
              <Button
                variant="brand"
                className="min-h-11 cursor-pointer px-6"
                disabled={
                  !files.length ||
                  uploading ||
                  work.isLoading ||
                  !!work.error ||
                  closed ||
                  submit.isPending
                }
                onClick={() => submit.mutate()}
              >
                <Send size={16} />
                {submit.isPending ? 'Đang nộp…' : revision ? 'Nộp lại bài đã sửa' : 'Nộp bài tập'}
              </Button>
            </>
          )}
          {closed && !submitted && (
            <p role="status" className="mt-3 text-sm text-amber-700">
              Đã hết hạn nộp. Hãy liên hệ tham vấn viên để được hỗ trợ.
            </p>
          )}
          {submit.isError && (
            <p role="alert" className="mt-3 text-sm text-red-700">
              {submit.error.message}
            </p>
          )}
        </section>
        {work.data?.versions?.length > 0 && (
          <SubmissionHistory
            exerciseId={exercise.id}
            versions={work.data.versions}
            files={work.data.files || []}
            rubric={work.data.rubric || []}
          />
        )}
      </div>
    </article>
  )
}
