import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Save } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useUpdateExercise } from '../data/useExerciseMutations'
import { withoutBookPages } from '../domain/bookDisplay'

import { AssignmentRequirementsFields } from './AssignmentRequirementsFields'
import { AssignmentTiming } from './AssignmentTiming'
import { WorksheetTableEditor } from './WorksheetTableEditor'

import { Badge, Button } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { apiFetch } from '@/core/http/httpClient'

/**
 * @file Trang **sửa chi tiết** một bài tập đã giao.
 *
 * Hộp thoại "Sửa bài tập" cũ chỉ đổi được tiêu đề, hướng dẫn và hạn nộp. Nhưng
 * đề bài của một bài CBT nằm phần lớn ở **bảng worksheet** (cột, dòng, chữ in
 * sẵn, định dạng ô) và ở **tài liệu đính kèm** — tham vấn viên gõ sai một cột
 * lúc giao thì phải sửa được, không phải xoá bài rồi giao lại (bệnh nhân đã
 * nhận thông báo, có khi đã làm dở).
 *
 * Vì bảng worksheet cần bề ngang, đây là **route riêng** chứ không phải modal
 * — cùng lý do với trang giao bài (`AssignmentComposerPage`).
 *
 * ## Hai thứ bị khoá khi bài đã có bài nộp
 *
 * `worksheetSnapshot` và `rubric` là **thoả thuận** với bài nộp: bài nộp
 * validate theo đúng schema lúc giao, và điểm được tính theo đúng tiêu chí đã
 * chốt. BE trả 409 nếu cố đổi (xem `ExerciseService.update` và route PATCH),
 * nên UI khoá luôn hai phần này và nói rõ lý do thay vì để người dùng sửa
 * xong mới nhận lỗi.
 */
export function AssignmentEditorPage() {
  const { clientId, courseId, exerciseId } = useParams()
  const [searchParams] = useSearchParams()
  const sessionNumber = Number(searchParams.get('sessionNumber')) || null
  const navigate = useNavigate()
  const update = useUpdateExercise()

  const safeClientId = clientId ?? ''
  const safeCourseId = courseId ?? ''
  const base = `/therapist/clients/${encodeURIComponent(safeClientId)}`

  const workKey = ['exercise-work', exerciseId]
  const work = useQuery({
    queryKey: workKey,
    queryFn: () => apiFetch(`/exercises/${encodeURIComponent(exerciseId)}/work`),
    enabled: Boolean(exerciseId),
  })

  const assignment = work.data?.assignment ?? null
  /** Bài đã có ít nhất một bài nộp → khoá worksheet + tiêu chí chấm. */
  const submitted = Boolean(assignment?.submittedAt) || (work.data?.versions?.length ?? 0) > 0

  const [form, setForm] = useState(null)
  const [snapshot, setSnapshot] = useState(null)
  /** Ảnh chụp gốc (chuỗi JSON) — để biết người dùng có sửa bảng hay không. */
  const [snapshotBaseline, setSnapshotBaseline] = useState(null)
  const [materialsUploading, setMaterialsUploading] = useState(false)
  const [error, setError] = useState('')

  // Nạp form đúng **một lần** khi dữ liệu về (không dùng effect để không ghi
  // đè lên nội dung người dùng đang gõ nếu query refetch).
  if (assignment && form === null) {
    setForm({
      title: assignment.title ?? '',
      description: assignment.description ?? '',
      dueDate: assignment.dueDate ?? '',
      allowLateSubmission: assignment.allowLateSubmission !== false,
      materials: (assignment.materials ?? []).map((material) => ({
        id: material.publicId || material.url,
        name: material.name,
        url: material.url,
        publicId: material.publicId,
        mime: material.mime,
        size: material.size,
      })),
      rubric: Array.isArray(work.data?.rubric) ? work.data.rubric : [],
    })
    setSnapshot(assignment.worksheetSnapshot ?? null)
    setSnapshotBaseline(
      assignment.worksheetSnapshot ? JSON.stringify(assignment.worksheetSnapshot) : null,
    )
  }

  const backTo = `${base}/courses/${encodeURIComponent(safeCourseId)}/workspace?sessionNumber=${sessionNumber ?? ''}&tab=assignments`
  const goBack = () => navigate(backTo)

  if (work.isLoading)
    return (
      <p role="status" className="p-8">
        Đang tải bài tập…
      </p>
    )
  if (work.error)
    return (
      <p role="alert" className="p-8 text-red-700">
        {work.error.message}
      </p>
    )
  if (!assignment || !form)
    return (
      <p role="alert" className="p-8 text-red-700">
        Không tìm thấy bài tập cần sửa.
      </p>
    )

  const patch = (next) => setForm((current) => ({ ...current, ...next }))
  const titleMissing = form.title.trim() === ''
  const rubricInvalid = form.rubric.some((criterion) => !criterion.label.trim())
  const busy = update.isPending || materialsUploading
  /**
   * Chỉ gửi `worksheetSnapshot` khi người dùng **thực sự** sửa bảng và bài
   * chưa có bài nộp. Gửi kèm ảnh chụp không đổi làm BE tưởng đổi schema và
   * trả 409 oan cho người chỉ muốn sửa tiêu đề.
   */
  const snapshotChanged =
    !submitted && snapshot !== null && JSON.stringify(snapshot) !== snapshotBaseline

  async function save() {
    if (titleMissing || rubricInvalid || (submitted && snapshotChanged)) return
    setError('')
    try {
      await update.mutateAsync({
        id: exerciseId,
        title: form.title,
        description: form.description,
        dueDate: form.dueDate,
        allowLateSubmission: form.allowLateSubmission,
        materials: form.materials,
        ...(submitted ? {} : { rubric: form.rubric }),
        ...(snapshotChanged ? { worksheetSnapshot: snapshot } : {}),
      })
      notify.success('Đã cập nhật bài tập.')
      goBack()
    } catch (caught) {
      setError(caught.message)
    }
  }

  return (
    <div className="course-assignment-page mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
      <Link to={backTo} className="inline-flex items-center gap-2 text-sm text-slate-600">
        <ArrowLeft size={16} /> Quay lại{' '}
        {sessionNumber ? `buổi ${sessionNumber}` : 'không gian trị liệu'}
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-widest text-brand-700">
          Buổi {sessionNumber ?? '—'} · Sửa bài tập
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Sửa chi tiết bài tập
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
          Chỉnh được cả bảng worksheet, tài liệu đính kèm, hạn nộp và tiêu chí chấm — như lúc giao
          bài. Bệnh nhân sẽ nhận thông báo về thay đổi này.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <AssignmentTiming
            exercise={{ createdAt: assignment.createdAt, updatedAt: assignment.updatedAt }}
          />
          {submitted && <Badge variant="warning">Đã có bài nộp — khoá worksheet và tiêu chí</Badge>}
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          {error}
        </p>
      )}

      <div className="space-y-6" aria-label="Nội dung sửa bài tập" role="region">
        <section aria-label="Bảng bài tập" className="min-w-0 space-y-3 rounded-lg border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Bảng bài tập</h2>
            {snapshot?.title && <Badge variant="brand">{withoutBookPages(snapshot.title)}</Badge>}
          </div>
          {snapshot ? (
            submitted ? (
              <>
                <p className="text-sm text-slate-600">
                  Bệnh nhân đã nộp bài nên bảng bị khoá để bài đã nộp còn khớp schema. Muốn đổi bảng
                  thì xoá bài và giao lại.
                </p>
                <WorksheetTableEditor
                  snapshot={snapshot}
                  answers={{}}
                  onChange={() => {}}
                  inputsReadOnly
                  readOnly
                />
              </>
            ) : (
              <>
                <p className="text-sm text-slate-600">
                  Sửa trực tiếp trên bảng: đổi chữ trong ô, thêm/xoá dòng–cột, kéo giãn cột, chọn
                  nhiều ô để tô định dạng như Excel.
                </p>
                <WorksheetTableEditor
                  snapshot={snapshot}
                  answers={{}}
                  onChange={() => {}}
                  inputsReadOnly
                  onSnapshotChange={setSnapshot}
                />
              </>
            )
          ) : (
            <p className="text-sm text-slate-500">
              Bài tập này không có bảng worksheet — bệnh nhân nộp tệp bài làm.
            </p>
          )}
        </section>

        <section aria-label="Yêu cầu bài nộp" className="min-w-0 space-y-4 border-t pt-5">
          <h2 className="text-lg font-semibold">Yêu cầu bài nộp</h2>
          <AssignmentRequirementsFields
            value={form}
            onChange={patch}
            disabled={update.isPending}
            onMaterialsBusy={setMaterialsUploading}
            rubricLocked={submitted}
          />
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
        <Button variant="outline" onClick={goBack} disabled={update.isPending}>
          Huỷ
        </Button>
        <Button variant="brand" onClick={save} disabled={busy || titleMissing || rubricInvalid}>
          <Save size={16} aria-hidden="true" />
          {update.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}
        </Button>
      </footer>
    </div>
  )
}
