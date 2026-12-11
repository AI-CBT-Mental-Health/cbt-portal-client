import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'

import { useLearning } from '../data/useLearning'
import { withoutBookPages } from '../domain/bookDisplay'
import { relatedWorksheetIds } from '../domain/relatedWorksheets'
import { buildWorksheetSnapshot } from '../domain/worksheetAssignment'

import { AssignmentRubricEditor } from './AssignmentRubricEditor'
import { WorksheetTableEditor } from './WorksheetTableEditor'

import { Badge, Button, Checkbox, Input, Label, Textarea } from '@/components/ui'
import { DatePicker } from '@/components/ui/date-picker'
import { FileUpload } from '@/components/ui/file-upload'
import { apiFetch } from '@/core/http/httpClient'
import { useCbtReference } from '@/features/curricula/data/useCbtReference'
import { useHandouts } from '@/features/handouts/data/useHandouts'
import { assignmentHandouts } from '@/features/handouts/domain/handoutCatalog'
import { WorksheetLibrary } from '@/features/handouts/ui/WorksheetLibrary'
import { useAuthStore } from '@/stores/authStore'

/**
 * @file Trang soạn bài tập của một buổi — thay cho hộp thoại popup.
 *
 * Soạn bài tập cần cả kho worksheet, bảng xem trước chỉnh được cấu trúc, hạn
 * nộp, tiêu chí chấm và tệp đính kèm. Nhồi vào modal thì bảng 7 cột bị bóp và
 * người dùng mất ngữ cảnh của buổi. Vì vậy đây là **route riêng**, có URL để
 * tải lại / chia sẻ, và quay về đúng buổi sau khi giao xong.
 */
export function AssignmentComposerPage() {
  const { clientId: routeClientId, courseId } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const cache = useQueryClient()
  const user = useAuthStore((s) => s.user)
  const clientId = routeClientId || user?.id
  const therapist = user?.role === 'therapist'
  // Chỉ tham vấn viên được giao bài, nên trang này luôn nằm trong nhánh
  // `/therapist/clients/:clientId`.
  const base = `/therapist/clients/${encodeURIComponent(clientId)}`
  const sessionNumber = Number(searchParams.get('sessionNumber')) || null
  const appointmentIdParam = searchParams.get('appointmentId')

  const learning = useLearning(clientId)
  const handouts = useHandouts()
  const reference = useCbtReference()

  const [dueDate, setDueDate] = useState('')
  const [allowLateSubmission, setAllowLateSubmission] = useState(false)
  const [assignmentError, setAssignmentError] = useState('')
  const [worksheetTitle, setWorksheetTitle] = useState('')
  const [worksheetDescription, setWorksheetDescription] = useState('')
  const [worksheetRubric, setWorksheetRubric] = useState([])
  const [worksheetMaterials, setWorksheetMaterials] = useState([])
  const [materialsUploading, setMaterialsUploading] = useState(false)
  const [assigning, setAssigning] = useState(false)
  /**
   * Worksheet giáo trình đã chọn — giữ **id** để tra lại đúng handout trong
   * catalog, không khớp theo tiêu đề (tiêu đề có thể trùng hoặc bị sửa).
   */
  const [selectedHandoutId, setSelectedHandoutId] = useState('')
  const [showAllWorksheets, setShowAllWorksheets] = useState(false)

  /**
   * `programs` có thể chứa enrollment trỏ tới giáo trình đã xoá mềm — khi đó
   * BE trả `curriculum: undefined`. Lọc trước khi so khớp, nếu không `.id`
   * của `undefined` làm sập cả trang.
   */
  const programs = (learning.data?.programs ?? []).filter((item) => item?.curriculum)
  const program = programs.find((item) => item.curriculum.id === courseId) || null
  const client = learning.data?.client ?? null
  const curriculum = program?.curriculum ?? null
  const sessions = program?.sessions ?? []
  const lesson = sessions.find((session) => session.number === sessionNumber) || null
  // Danh sách lịch hẹn của buổi — sắp xếp trên bản sao để không đổi mảng gốc.
  const scheduled = [...(program?.appointments ?? [])]
    .filter((appointment) => appointment.sessionNumber === sessionNumber)
    .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))
  const appointment =
    scheduled.find((item) => item.id === appointmentIdParam) || scheduled[0] || null

  const catalog = useMemo(() => assignmentHandouts(handouts.data?.handouts || []), [handouts.data])
  const relatedIds = relatedWorksheetIds(reference.data, curriculum, sessionNumber)
  const relatedHandouts = catalog.filter((handout) => relatedIds.includes(handout.id))
  /**
   * Buổi **chưa được gắn worksheet** nào (chương trình tự soạn, không phải
   * template có module nguồn) → mở thẳng toàn bộ kho. Lọc theo buổi ở đây
   * chỉ ra danh sách rỗng, và một kho trống ngay khi mở trang không cho tham
   * vấn viên biết phải làm gì tiếp.
   */
  const hasRelatedHandouts = relatedHandouts.length > 0
  const showAll = showAllWorksheets || !hasRelatedHandouts
  const visibleHandouts = showAll ? catalog : relatedHandouts
  const selectedHandout = catalog.find((item) => item.id === selectedHandoutId) || null
  /**
   * Snapshot đã chọn — có thể đã **chỉnh cấu trúc** (thêm dòng/cột, đổi tên
   * cột) ngay trên bảng. `catalogSnapshot` là bản gốc; khi người dùng chọn
   * handout khác, bản chỉnh sửa cũ bị bỏ.
   *
   * Điều chỉnh state ngay trong render (không dùng `useEffect`) để không có
   * khung hình nào hiển thị bảng của handout trước đó.
   */
  const catalogSnapshot = useMemo(
    () => (selectedHandout ? buildWorksheetSnapshot(selectedHandout) : null),
    [selectedHandout],
  )
  const [editedBase, setEditedBase] = useState(null)
  const [editedSnapshot, setEditedSnapshot] = useState(null)
  if (editedBase !== catalogSnapshot) {
    setEditedBase(catalogSnapshot)
    setEditedSnapshot(catalogSnapshot)
  }
  const worksheetSnapshot = editedBase === catalogSnapshot ? editedSnapshot : catalogSnapshot

  const backTo = `${base}/courses/${encodeURIComponent(courseId)}/workspace?sessionNumber=${sessionNumber ?? ''}&tab=assignments`

  if (!therapist) return <Navigate replace to={backTo} />
  if (learning.isLoading)
    return (
      <p role="status" className="p-8">
        Đang tải buổi trị liệu…
      </p>
    )
  if (learning.error)
    return (
      <p role="alert" className="p-8 text-red-700">
        {learning.error.message}
      </p>
    )
  if (!program || !lesson)
    return (
      <p role="alert" className="p-8 text-red-700">
        Không tìm thấy buổi trị liệu cần giao bài tập.
      </p>
    )

  async function submit() {
    setAssigning(true)
    setAssignmentError('')
    try {
      await apiFetch('/exercises', {
        method: 'POST',
        body: {
          clientId: client.id,
          title: worksheetTitle,
          description: worksheetDescription,
          rubric: worksheetRubric,
          materials: worksheetMaterials,
          sessionId: appointment.id,
          dueDate: dueDate ? dueDate.slice(0, 10) : null,
          allowLateSubmission,
          ...(worksheetSnapshot ? { worksheetSnapshot } : {}),
        },
      })
      await cache.invalidateQueries({ queryKey: ['learning'] })
      navigate(backTo)
    } catch (error) {
      setAssignmentError(error.message)
    } finally {
      setAssigning(false)
    }
  }

  return (
    <div className="course-assignment-page mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
      <Link to={backTo} className="inline-flex items-center gap-2 text-sm text-slate-600">
        <ArrowLeft size={16} /> Quay lại buổi {lesson.number}
      </Link>

      <header className="space-y-2">
        <p className="text-xs font-semibold tracking-widest text-brand-700">
          Buổi {lesson.number} · {curriculum.title}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Giao bài tập</h1>
        <p className="max-w-3xl text-sm leading-relaxed text-slate-600">
          Chọn bài dạng bảng trong kho giáo trình hoặc giao bài tự do cho{' '}
          {client?.nickname || 'khách hàng'}. Hạn nộp tính đến 23:59 ngày đã chọn (giờ Việt Nam).
        </p>
      </header>

      {assignmentError && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
        >
          {assignmentError}
        </p>
      )}

      <div className="space-y-6" aria-label="Nội dung giao bài tập" role="region">
        <section aria-label="Chọn worksheet giáo trình" className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Worksheet giáo trình</h2>
            <div className="flex flex-wrap items-center gap-2">
              {hasRelatedHandouts && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAllWorksheets((current) => !current)}
                >
                  {showAll ? 'Chỉ xem bài liên quan đến buổi này' : 'Xem toàn bộ kho bài tập'}
                </Button>
              )}
              {selectedHandout && (
                <Badge variant="brand">Đã chọn: {withoutBookPages(selectedHandout.title)}</Badge>
              )}
            </div>
          </div>
          {handouts.isLoading && (
            <p role="status" className="text-sm text-slate-500">
              Đang tải kho bài cá nhân…
            </p>
          )}
          {handouts.error && (
            <div
              role="alert"
              className="flex flex-wrap items-center gap-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
            >
              <span className="min-w-0 flex-1">
                Không tải được kho bài cá nhân. Kho bài giáo trình vẫn dùng được bình thường.
              </span>
              {handouts.refetch && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => handouts.refetch()}
                >
                  Thử lại
                </Button>
              )}
            </div>
          )}
          {!hasRelatedHandouts && !handouts.isLoading && (
            <p className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              Buổi này chưa được gắn worksheet nào trong giáo trình, nên bên dưới là toàn bộ kho bài
              tập. Chọn một bài để xem trước và giao, hoặc để trống worksheet và giao bài tự do.
            </p>
          )}
          <WorksheetLibrary
            items={visibleHandouts}
            selectedId={selectedHandoutId}
            onSelect={(handout) => {
              setSelectedHandoutId(handout.id)
              setWorksheetTitle(withoutBookPages(handout.title))
              setWorksheetDescription(withoutBookPages(handout.description || ''))
            }}
          />
          {selectedHandoutId && (
            <Button
              variant="link"
              size="sm"
              className="justify-start px-0 text-sm text-slate-600"
              onClick={() => setSelectedHandoutId('')}
            >
              Bỏ chọn worksheet — giao bài tự do
            </Button>
          )}
          {worksheetSnapshot && (
            <section
              aria-label="Xem trước bảng bài tập"
              className="min-w-0 space-y-3 rounded-lg border p-4"
            >
              <h3 className="font-semibold">
                Bảng bài tập sẽ giao ·{' '}
                {selectedHandout
                  ? withoutBookPages(selectedHandout.title)
                  : withoutBookPages(worksheetSnapshot.title)}
              </h3>
              <p className="text-sm text-slate-600">
                Sửa trực tiếp trên bảng: bấm vào tên cột để đổi, dùng nút thùng rác để xoá dòng/cột,
                hoặc thêm dòng/cột ngay trong bảng. Người bệnh sẽ điền trực tiếp vào bảng này.
              </p>
              <WorksheetTableEditor
                snapshot={worksheetSnapshot}
                answers={{}}
                onChange={() => {}}
                inputsReadOnly
                onSnapshotChange={(next) => {
                  setEditedBase(catalogSnapshot)
                  setEditedSnapshot(next)
                }}
              />
            </section>
          )}
        </section>

        <section aria-label="Yêu cầu bài nộp" className="min-w-0 space-y-4 border-t pt-5">
          <h2 className="text-lg font-semibold">Yêu cầu bài nộp</h2>
          <div className="flex flex-wrap items-end gap-4">
            <div className="text-sm font-medium">
              Hạn nộp (để trống nếu không giới hạn)
              <DatePicker value={dueDate} onChange={setDueDate} label="Chọn hạn nộp" />
            </div>
            <label className="flex items-center gap-2 pb-2 text-sm">
              <Checkbox
                checked={allowLateSubmission}
                onCheckedChange={(checked) => setAllowLateSubmission(checked === true)}
              />{' '}
              Cho phép nộp trễ
            </label>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-1">
              <Label htmlFor="worksheet-title">Tên bài tập</Label>
              <span className="text-rose-600" aria-hidden="true">
                *
              </span>
            </div>
            <Input
              id="worksheet-title"
              maxLength={500}
              required
              aria-required="true"
              value={worksheetTitle}
              onChange={(event) => setWorksheetTitle(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="worksheet-description">Hướng dẫn làm bài</Label>
            <Textarea
              id="worksheet-description"
              maxLength={2000}
              className="min-h-24"
              value={worksheetDescription}
              onChange={(event) => setWorksheetDescription(event.target.value)}
            />
          </div>
          <FileUpload
            scope="handouts"
            label="Tài liệu bài tập"
            hint="Word, PowerPoint, Excel, PDF, ảnh hoặc video; tối đa 20 tệp, 50 MB mỗi tệp."
            maxSizeMb={50}
            editableName
            value={worksheetMaterials}
            onBusy={setMaterialsUploading}
            onChange={(items) => setWorksheetMaterials(items.slice(0, 20))}
          />
          <AssignmentRubricEditor value={worksheetRubric} onChange={setWorksheetRubric} />
        </section>
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-3 border-t pt-4">
        {!appointment && (
          <p className="mr-auto text-sm text-slate-500">
            Tạo lịch hẹn của buổi trước khi giao bài tập.
          </p>
        )}
        <Button variant="outline" asChild>
          <Link to={backTo} aria-disabled={assigning}>
            Huỷ
          </Link>
        </Button>
        <Button
          variant="brand"
          disabled={
            materialsUploading ||
            !worksheetTitle.trim() ||
            !appointment ||
            assigning ||
            worksheetRubric.some((criterion) => !criterion.label.trim())
          }
          onClick={submit}
        >
          {assigning ? 'Đang giao…' : 'Giao bài tập'}
        </Button>
      </footer>
    </div>
  )
}
