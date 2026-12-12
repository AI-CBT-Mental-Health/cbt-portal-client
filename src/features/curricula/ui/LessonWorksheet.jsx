import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, FileText, Send } from 'lucide-react'
import { useEffect, useState } from 'react'

import { withoutBookPages } from '../domain/bookDisplay'
import {
  answersFromWorksheetRows,
  missingRequiredFields,
  worksheetRowsFromAnswers,
} from '../domain/worksheetAssignment'

import { AssignmentMaterials } from './AssignmentMaterials'
import { SubmissionFiles } from './SubmissionFiles'
import { SubmissionHistory } from './SubmissionHistory'
import { WorksheetForm } from './WorksheetForm'

import { Button } from '@/components/ui'
import { formatDate } from '@/core/format'
import { apiFetch } from '@/core/http/httpClient'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'

export function LessonWorksheet({ exercise, heading = true }) {
  const cache = useQueryClient()
  const [files, setFiles] = useState([])
  const [answers, setAnswers] = useState({})
  const [uploading, setUploading] = useState(false)
  const [replacing, setReplacing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const workKey = ['exercise-work', exercise.id]
  const work = useQuery({
    queryKey: workKey,
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`),
  })
  const latest = work.data?.versions?.[0]
  /**
   * Bài đang chờ thân chủ **nộp lại** — tham vấn viên đã yêu cầu sửa.
   *
   * Nhận diện qua 3 nguồn, vì cả 3 đều có thể là nguồn sự thật tuỳ đường nộp:
   * review `revision` của phiên bản mới nhất (bài có phiên bản) · trạng thái
   * `revision_requested` của bài tập (endpoint `request-resubmission` cho bài
   * nộp một lượt) · trạng thái trên row danh sách.
   */
  const revision =
    latest?.review?.action === 'revision' ||
    work.data?.assignment?.status === 'revision_requested' ||
    exercise.status === 'revision_requested'
  /**
   * Lý do cần nộp lại — ưu tiên nhận xét của phiên bản đang bị yêu cầu sửa,
   * fallback về `gradeFeedback` (đường nộp cũ dùng cột này để lưu lý do).
   */
  const revisionReason =
    (latest?.review?.action === 'revision' ? latest.review.feedback : '') ||
    work.data?.assignment?.gradeFeedback ||
    exercise.gradeFeedback ||
    ''
  const answer =
    latest?.answer || (work.data?.assignment ? work.data.assignment.answer : exercise.answer)
  const latestFiles = (answer?.attachments || [])
    .map((item) => work.data?.files?.find((file) => file.id === item.id))
    .filter(Boolean)
  /**
   * Ảnh chụp worksheet lúc giao — nguồn sự thật cho form có cấu trúc.
   *
   * Ưu tiên snapshot từ endpoint bài nộp (mới nhất), fallback sang snapshot
   * đã kèm trong danh sách bài tập (`exercise.worksheetSnapshot`).
   */
  const snapshot = work.data?.assignment?.worksheetSnapshot || exercise.worksheetSnapshot || null
  const submittedWorksheetRows = answer?.worksheetRows || null
  /**
   * Đồng bộ state form với bài đã nộp — để bệnh nhân thấy lại câu trả lời cũ
   * khi nộp bài khác, và để hiển thị bài đã nộp.
   */
  useEffect(() => {
    if (!snapshot || !submittedWorksheetRows) return
    setAnswers(answersFromWorksheetRows(snapshot, submittedWorksheetRows))
  }, [snapshot, submittedWorksheetRows])
  const missing = missingRequiredFields(snapshot, answers)
  const worksheetRows = worksheetRowsFromAnswers(snapshot, answers)
  const submit = useMutation({
    mutationFn: () =>
      apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`, {
        method: 'POST',
        body: snapshot
          ? { worksheetRows }
          : { attachments: files.map((file) => ({ id: file.id })) },
      }),
    onSuccess: () => {
      setReplacing(false)
      setFiles([])
      for (const queryKey of [workKey, ['exercises'], ['learning'], ['homework']])
        cache.invalidateQueries({ queryKey })
    },
  })
  const withdraw = useMutation({
    mutationFn: () =>
      apiFetch(`/exercises/${encodeURIComponent(exercise.id)}/work`, { method: 'DELETE' }),
    onSuccess: () => {
      submit.reset()
      setReplacing(false)
      setConfirmDelete(false)
      setFiles([])
      setAnswers({})
      cache.setQueryData(workKey, (data) => ({
        ...data,
        versions: [],
        assignment: { ...data?.assignment, status: 'assigned', answer: null },
      }))
      for (const queryKey of [workKey, ['exercises'], ['learning'], ['homework']])
        cache.invalidateQueries({ queryKey })
    },
  })
  const [openedAt] = useState(() => Date.now())
  const closed =
    !revision &&
    exercise.allowLateSubmission === false &&
    exercise.dueDate &&
    openedAt > new Date(`${exercise.dueDate.slice(0, 10)}T23:59:59.999+07:00`).getTime()
  const submitted =
    !replacing &&
    !revision &&
    (Boolean(latest) ||
      ['submitted', 'graded'].includes(work.data?.assignment?.status || exercise.status) ||
      submit.isSuccess)
  /**
   * Bài nộp dạng worksheet không cần tệp; bài nộp tệp vẫn cần ít nhất 1 tệp.
   */
  const hasContent = snapshot ? missing.length === 0 : files.length > 0
  /**
   * Nguồn trích dẫn của worksheet. `withoutBookPages` có thể gỡ **cả** chuỗi
   * khi nguồn chỉ gồm số trang ("*(tr. 158)*"), nên dòng "Nguồn:" rỗng không
   * được in ra.
   */
  const cleanSource = snapshot?.source ? withoutBookPages(snapshot.source) : ''
  return (
    <article className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <header className="border-b border-slate-200 px-6 py-7 sm:px-8">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-700">
          <FileText size={16} /> {snapshot ? 'Bài tập có cấu trúc' : 'Bài tập nộp tệp'}
        </p>
        {heading && (
          <h3 className="mt-3 text-2xl font-semibold text-slate-900">
            {withoutBookPages(exercise.title)}
          </h3>
        )}
        {cleanSource && <p className="mt-2 text-xs text-slate-500">Nguồn: {cleanSource}</p>}
        {heading && (
          <p className="mt-3 text-sm text-slate-500">
            {exercise.dueDate
              ? `Hạn nộp: ${formatDate(exercise.dueDate)} · 23:59 (giờ Việt Nam)`
              : 'Không giới hạn hạn nộp'}
          </p>
        )}
      </header>
      <div className="space-y-8 p-6 sm:p-8">
        <section aria-label="Hướng dẫn làm bài">
          <h4 className="text-base font-semibold">1. Đọc hướng dẫn</h4>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
            {exercise.description
              ? withoutBookPages(exercise.description)
              : snapshot
                ? 'Điền các ô theo hướng dẫn trong buổi trị liệu. Nếu chưa rõ yêu cầu, hãy nhắn tham vấn viên trước khi làm.'
                : 'Thực hiện bài tập theo hướng dẫn trong buổi trị liệu. Lưu kết quả thành tài liệu, ảnh hoặc video rồi tải lên bên dưới. Nếu chưa rõ yêu cầu, hãy nhắn tham vấn viên trước khi làm.'}
          </p>
        </section>
        <AssignmentMaterials materials={exercise.materials || []} />
        {work.error && <p role="alert">Không tải được bài nộp. Vui lòng thử lại.</p>}
        {revision && (
          <div
            role="status"
            className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
          >
            <strong>Tham vấn viên yêu cầu bạn nộp lại bài</strong>
            {revisionReason ? <p className="mt-2">{revisionReason}</p> : null}
            <p className="mt-2">
              {snapshot
                ? 'Sửa lại các ô bên dưới rồi nộp lại. Bài nộp trước vẫn được giữ trong lịch sử.'
                : 'Tải bản đã sửa lên và nộp lại. Bài nộp trước vẫn được giữ trong lịch sử.'}
            </p>
          </div>
        )}
        {snapshot ? (
          <section aria-label="Điền worksheet">
            <h4 className="mb-4 text-base font-semibold">
              2. {submitted ? 'Câu trả lời đã nộp' : 'Điền worksheet'}
            </h4>
            {work.isLoading && <p role="status">Đang tải bài đã nộp…</p>}
            <WorksheetForm
              snapshot={snapshot}
              answers={answers}
              readOnly={submitted && !replacing}
              onChange={(fieldId, value) =>
                setAnswers((previous) => ({ ...previous, [fieldId]: value }))
              }
            />
            {!submitted && missing.length > 0 && (
              <p className="mt-4 text-sm text-amber-800">
                Còn {missing.length} ô bắt buộc chưa điền.
              </p>
            )}
          </section>
        ) : (
          <section aria-label="Tải bài làm">
            <h4 className="mb-4 text-base font-semibold">
              2. {submitted ? 'Tệp đã nộp' : 'Thêm tệp bài làm'}
            </h4>
            {work.isLoading && <p role="status">Đang tải bài đã nộp…</p>}
            {answer?.html ? (
              <div
                className="article-content"
                dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(answer.html) }}
              />
            ) : answer?.text ? (
              <p className="whitespace-pre-wrap text-sm leading-7">{answer.text}</p>
            ) : null}
            {submitted &&
              !work.isLoading &&
              !work.error &&
              !latestFiles.length &&
              !answer?.text &&
              !answer?.html && (
                <p role="status" className="text-sm text-amber-800">
                  Bài tập được ghi nhận đã nộp nhưng chưa có nội dung hoặc tệp bài làm được lưu. Hãy
                  liên hệ tham vấn viên để kiểm tra.
                </p>
              )}
            <SubmissionFiles
              exerciseId={exercise.id}
              files={submitted ? latestFiles : files}
              onChange={setFiles}
              readOnly={submitted || closed || submit.isPending}
              onBusy={setUploading}
            />
          </section>
        )}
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
                {snapshot
                  ? 'Kiểm tra lại các ô đã điền trước khi gửi. Câu trả lời của bạn chỉ được chia sẻ với người có quyền phụ trách bài tập.'
                  : 'Kiểm tra đúng tệp trước khi gửi. Tệp của bạn chỉ được chia sẻ với người có quyền phụ trách bài tập.'}
              </p>
              <Button
                variant="brand"
                className="min-h-11 cursor-pointer px-6"
                disabled={
                  !hasContent ||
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
        {submitted && (
          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                disabled={closed || withdraw.isPending || !!work.error || work.isLoading}
                onClick={() => {
                  submit.reset()
                  setReplacing(true)
                  setFiles([])
                }}
              >
                Nộp bài khác
              </Button>
              <Button
                variant="outline"
                disabled={withdraw.isPending}
                onClick={() => setConfirmDelete(true)}
              >
                Huỷ / xoá bài nộp
              </Button>
            </div>
            {confirmDelete && (
              <div
                className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4"
                role="alert"
              >
                <p>
                  Xoá nội dung, lịch sử nộp và điểm của bài này? Bài tập sẽ trở về chưa nộp. Tệp tải
                  lên được giữ để bạn có thể dùng lại.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={withdraw.isPending} onClick={() => withdraw.mutate()}>
                    {withdraw.isPending ? 'Đang xoá…' : 'Xác nhận xoá bài nộp'}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={withdraw.isPending}
                    onClick={() => setConfirmDelete(false)}
                  >
                    Giữ bài nộp
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
        {replacing && (
          <Button
            variant="outline"
            disabled={submit.isPending}
            onClick={() => {
              setReplacing(false)
              setFiles([])
            }}
          >
            Huỷ thay bài — giữ bài đã nộp
          </Button>
        )}
        {withdraw.isError && <p role="alert">{withdraw.error.message}</p>}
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
