import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { useCbtReference } from '../data/useCbtReference'
import { useUpdateCurriculum, fromCurriculumApi } from '../data/useMyCurricula'
import { withoutBookPages } from '../domain/bookDisplay'
import { relatedWorksheetIds } from '../domain/relatedWorksheets'
import { buildWorksheetSnapshot } from '../domain/worksheetAssignment'

import { AssignedExerciseActions } from './AssignedExerciseActions'
import { AssignmentRubricEditor } from './AssignmentRubricEditor'
import { CourseIntroduction } from './CourseIntroduction'
import { CourseOutline, CourseLessonNavigation } from './CourseOutline'
import { InlineLessonEditor } from './InlineLessonEditor'
import { LearningSessionRoom } from './LearningSessionRoom'
import { LessonMaterials } from './LessonMaterials'
import { LessonWorksheet } from './LessonWorksheet'
import { CancellationInfo } from './ProgramCatalog'

import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import { SessionModuleList } from '@/components/curriculum/session-module-select'
import {
  Button,
  Checkbox,
  Input,
  Textarea,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { DatePicker } from '@/components/ui/date-picker'
import { FileUpload } from '@/components/ui/file-upload'
import { Progress } from '@/components/ui/progress'
import { apiFetch } from '@/core/http/httpClient'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { useCreateThread } from '@/features/chat/data/useChatSocket'
import { useHandouts } from '@/features/handouts/data/useHandouts'
import { AppointmentResponse } from '@/features/schedule/ui/AppointmentResponse'
import { SubmissionInbox } from '@/features/treatment/ui/SubmissionInbox'
import { useAuthStore } from '@/stores/authStore'

export function LearningWorkspace({
  program,
  assignments = [],

  client,
  base,
  therapist,
  workspace = true,
}) {
  const { curriculum, enrollment, sessions, appointments } = program
  const navigate = useNavigate()
  const createChat = useCreateThread()
  const [chatError, setChatError] = useState('')
  const openCompanionChat = async () => {
    setChatError('')
    try {
      const thread = await createChat.mutateAsync(
        therapist ? { clientId: client.id } : { counselorId: enrollment.counselorId },
      )
      navigate(`/${therapist ? 'therapist' : 'client'}/chat/${encodeURIComponent(thread.id)}`)
    } catch (error) {
      setChatError(error.message || 'Không mở được cuộc trò chuyện. Vui lòng thử lại.')
    }
  }
  const [searchParams, setSearchParams] = useSearchParams()
  const number = Number(searchParams.get('sessionNumber')) || null
  const showLesson = number !== null
  const [viewedAt] = useState(() => Date.now())
  const [tab, setTab] = useState(() =>
    ['mine', 'library', 'submitted', 'practice'].includes(searchParams.get('tab'))
      ? 'assignments'
      : ['room', 'assignments', 'content'].includes(searchParams.get('tab'))
        ? searchParams.get('tab')
        : 'content',
  )

  const [composing, setComposing] = useState(false)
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
  const handouts = useHandouts()
  const reference = useCbtReference()
  const [showAllWorksheets, setShowAllWorksheets] = useState(false)
  const catalog = handouts.data?.handouts || []
  const relatedIds = relatedWorksheetIds(reference.data, curriculum, number)
  const relatedHandouts = catalog.filter((handout) => relatedIds.includes(handout.id))
  const visibleHandouts = showAllWorksheets ? catalog : relatedHandouts
  const selectedHandout = catalog.find((h) => h.id === selectedHandoutId) || null
  const worksheetSnapshot = useMemo(
    () => (selectedHandout ? buildWorksheetSnapshot(selectedHandout) : null),
    [selectedHandout],
  )

  const cache = useQueryClient()
  const [editing, setEditing] = useState(false)
  const [editingLesson, setEditingLesson] = useState(null)
  const [lessonError, setLessonError] = useState('')
  const [deletingLesson, setDeletingLesson] = useState(null)
  const [selectedLessons, setSelectedLessons] = useState([])
  const [lessonSearch, setLessonSearch] = useState('')
  const [cancelAppointment, setCancelAppointment] = useState(null)
  const [cancelReason, setCancelReason] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelError, setCancelError] = useState('')
  const update = useUpdateCurriculum()
  const user = useAuthStore((s) => s.user)
  const pendingEnrollment = enrollment.status === 'pending'
  const join = useMutation({
    mutationFn: () =>
      apiFetch(`/curricula/enrollments/${encodeURIComponent(enrollment.id)}/accept`, {
        method: 'POST',
      }),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['enrollments'] }),
        cache.invalidateQueries({ queryKey: ['learning'] }),
      ])
      navigate(`${base}/courses/${encodeURIComponent(curriculum.id)}/workspace`)
    },
  })
  const lesson = sessions.find((s) => s.number === number) || sessions[0]
  const scheduled = appointments
    .filter((s) => s.sessionNumber === lesson?.number)
    .sort((a, b) => new Date(b.scheduledAt) - new Date(a.scheduledAt))
  const [appointmentId, setAppointmentId] = useState(() => searchParams.get('appointmentId'))
  const appointment = scheduled.find((s) => s.id === appointmentId) || scheduled[0]
  const canEdit = therapist && curriculum.authorCounselorId === user?.id
  const sessionAssignments = assignments.filter((a) => scheduled.some((s) => s.id === a.sessionId))

  async function saveLessons(next) {
    setLessonError('')
    try {
      await update.mutateAsync({ id: curriculum.id, patch: { ...curriculum, sessions: next } })
      await cache.invalidateQueries({ queryKey: ['learning'] })
      setEditingLesson(null)
      setDeletingLesson(null)
      setSelectedLessons([])
    } catch (error) {
      setLessonError(error.message || 'Không lưu được buổi. Vui lòng thử lại.')
    }
  }
  const isLessonCompleted = (sessionNumber) =>
    appointments.some((item) => item.sessionNumber === sessionNumber && item.status === 'completed')
  const pendingAppointments = (sessionNumber) =>
    appointments.filter(
      (item) =>
        item.sessionNumber === sessionNumber && ['scheduled', 'proposed'].includes(item.status),
    )
  const isDeletionBlocked = (sessionNumber) =>
    isLessonCompleted(sessionNumber) || pendingAppointments(sessionNumber).length > 0
  const visibleSessions = sessions.filter((session) =>
    [
      session.title,
      ...(session.objectives || []),
      ...(session.agenda || []).map((item) => (typeof item === 'string' ? item : item.item)),
    ]
      .join(' ')
      .toLocaleLowerCase('vi')
      .includes(lessonSearch.trim().toLocaleLowerCase('vi')),
  )
  const removable = sessions
    .filter((session) => !isDeletionBlocked(session.number))
    .map((session) => session.number)
  const openLesson = (sessionNumber) => {
    navigate(
      `${base}/courses/${encodeURIComponent(curriculum.id)}/workspace?sessionNumber=${sessionNumber}`,
    )

    setComposing(false)
    setAppointmentId(null)
  }
  const openOverview = () => setSearchParams({})
  return (
    <div
      className={`course-workspace mx-auto w-full space-y-6 py-6 sm:py-8 ${showLesson ? 'is-studying' : ''} ${showLesson && tab === 'room' ? 'is-room-tab' : ''}`}
    >
      <Link
        to={
          showLesson
            ? `${base}/courses/${encodeURIComponent(curriculum.id)}/workspace`
            : workspace
              ? `${base}/courses/${encodeURIComponent(curriculum.id)}`
              : base
        }
        className="inline-flex items-center gap-2 text-sm text-slate-500"
      >
        <ArrowLeft size={16} />{' '}
        {showLesson
          ? 'Nội dung chương trình'
          : workspace
            ? 'Giới thiệu chương trình'
            : therapist
              ? `Các chương trình · ${client?.nickname || ''}`
              : 'Các chương trình'}
      </Link>
      <header className="care-course-header">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="min-w-0 flex-1 sm:min-w-64">
            <p className="mb-2 text-xs font-semibold tracking-wider text-brand-700">
              Lộ trình điều trị{client?.nickname ? ` · ${client.nickname}` : ''}
            </p>
            <h1 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {curriculum.title}
            </h1>
            {curriculum.subtitle && (
              <p className="mt-2 text-base text-slate-700">{curriculum.subtitle}</p>
            )}
            {!workspace && curriculum.summary && (
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-500">
                {curriculum.summary}
              </p>
            )}
          </div>
          {!workspace &&
            pendingEnrollment &&
            (user?.role === 'client' ? (
              <div className="space-y-2">
                <Button variant="brand" disabled={join.isPending} onClick={() => join.mutate()}>
                  {join.isPending ? 'Đang tham gia…' : 'Tham gia lộ trình'}
                </Button>
                {join.isError && (
                  <p role="alert" className="text-sm text-red-700">
                    {join.error.message || 'Chưa thể tham gia. Vui lòng thử lại.'}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-600">Đang chờ khách hàng tham gia lộ trình.</p>
            ))}
          {!workspace && !pendingEnrollment && (
            <Link
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand-700 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-800"
              to={`${base}/courses/${encodeURIComponent(curriculum.id)}/workspace`}
            >
              {enrollment.progress > 0 ? 'Tiếp tục lộ trình' : 'Vào lộ trình điều trị'}{' '}
              <ChevronRight size={18} />
            </Link>
          )}
          {canEdit && !showLesson && (
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil size={16} /> Chỉnh sửa chương trình
            </Button>
          )}
        </div>
        <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <BookOpen size={17} />
            <span>{sessions.length} buổi</span>
            <span>·</span>
            <span>{enrollment.progress}% hoàn thành</span>
          </div>
          <Progress
            className="h-1.5 w-full sm:max-w-56"
            value={enrollment.progress}
            aria-label="Tiến độ chương trình"
          />
        </div>
      </header>
      {!workspace && <CourseIntroduction curriculum={curriculum} sessions={sessions} />}
      <CancellationInfo enrollment={enrollment} />
      {enrollment.cancelledAt && (
        <section className="cbt-surface p-5">
          <h2 className="font-semibold">Lịch hẹn đã hủy</h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            {appointments
              .filter((a) => a.status === 'cancelled')
              .map((a) => (
                <li key={a.id}>
                  Buổi {a.sessionNumber} · {new Date(a.scheduledAt).toLocaleString('vi-VN')}
                </li>
              ))}
          </ul>
        </section>
      )}
      <Dialog
        open={!!editingLesson}
        onOpenChange={(open) => {
          if (!open && !update.isPending) setEditingLesson(null)
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {editingLesson?.title ? `Sửa buổi ${editingLesson.number}` : 'Thêm buổi'}
            </DialogTitle>
            <DialogDescription>Cập nhật nội dung, kế hoạch và tài liệu của buổi.</DialogDescription>
          </DialogHeader>
          {editingLesson && (
            <InlineLessonEditor
              key={editingLesson.number}
              lesson={editingLesson}
              pending={update.isPending}
              error={lessonError}
              onCancel={() => setEditingLesson(null)}
              onSave={(draft) =>
                saveLessons(
                  sessions.some((item) => item.number === draft.number)
                    ? sessions.map((item) => (item.number === draft.number ? draft : item))
                    : [...sessions, draft],
                )
              }
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!cancelAppointment}
        onOpenChange={(open) => {
          if (!open && !cancelling) setCancelAppointment(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hủy lịch hẹn buổi {cancelAppointment?.sessionNumber}</DialogTitle>
            <DialogDescription>
              Lịch hẹn được giữ trong lịch sử với trạng thái đã hủy. Khách hàng sẽ nhận thông báo
              hủy lịch.
            </DialogDescription>
          </DialogHeader>
          <label htmlFor="appointment-cancel-reason" className="text-sm font-medium">
            Lý do hủy lịch
          </label>
          <Textarea
            id="appointment-cancel-reason"
            maxLength={2000}
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            className="min-h-28 rounded-xl border p-3"
          />
          {cancelError && (
            <p role="alert" className="text-sm text-red-700">
              {cancelError}
            </p>
          )}
          <Button
            disabled={!cancelReason.trim() || cancelling}
            onClick={async () => {
              setCancelling(true)
              setCancelError('')
              try {
                await apiFetch(`/schedule/sessions/${encodeURIComponent(cancelAppointment.id)}`, {
                  method: 'PATCH',
                  body: { status: 'cancelled', cancellationReason: cancelReason.trim() },
                })
                await Promise.all(
                  ['learning', 'schedule', 'learning-room'].map((key) =>
                    cache.invalidateQueries({ queryKey: [key] }),
                  ),
                )
                setCancelAppointment(null)
              } catch (error) {
                setCancelError(error.message || 'Không hủy được lịch hẹn.')
              } finally {
                setCancelling(false)
              }
            }}
          >
            {cancelling ? 'Đang hủy…' : 'Xác nhận hủy và thông báo'}
          </Button>
        </DialogContent>
      </Dialog>
      {deletingLesson && (
        <section className="cbt-surface space-y-3 p-5" role="alert">
          <p>Xóa {deletingLesson.length} buổi đã chọn? Số của các buổi khác được giữ nguyên.</p>
          {lessonError && <p className="text-red-700">{lessonError}</p>}
          <div className="flex gap-3">
            <Button
              disabled={update.isPending}
              onClick={() =>
                saveLessons(sessions.filter((item) => !deletingLesson.includes(item.number)))
              }
            >
              Xác nhận xóa buổi
            </Button>
            <Button
              variant="outline"
              disabled={update.isPending}
              onClick={() => setDeletingLesson(null)}
            >
              Giữ lại
            </Button>
          </div>
        </section>
      )}
      {appointments.some((item) => item.status === 'cancelled') && (
        <section
          aria-label="Lịch hẹn đã hủy"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-5"
        >
          <h3 className="font-semibold text-amber-900">Lịch hẹn đã hủy</h3>
          <ul className="mt-2 space-y-2 text-sm text-amber-900">
            {appointments
              .filter((item) => item.status === 'cancelled')
              .map((item) => (
                <li key={item.id}>
                  Buổi {item.sessionNumber}
                  {item.scheduledAt
                    ? ` · ${new Date(item.scheduledAt).toLocaleString('vi-VN')}`
                    : ''}{' '}
                  — Đã hủy. Lịch này không còn diễn ra.
                </li>
              ))}
          </ul>
        </section>
      )}
      {workspace && (
        <div className="course-study-layout">
          <CourseOutline
            curriculum={curriculum}
            sessions={sessions}
            progress={enrollment.progress}
            selectedNumber={number}
            onSelect={openLesson}
            onOverview={openOverview}
            isCompleted={isLessonCompleted}
          />
          <div
            className={`course-study-content ${searchParams.get('notificationTarget') ? 'ring-2 ring-brand-500 ring-inset' : ''}`}
          >
            {searchParams.get('notificationTarget') && (
              <p role="status" className="mb-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                Đang hiển thị buổi hẹn được nhắc trong thông báo.
              </p>
            )}
            {!showLesson && (
              <section className="space-y-4">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Nội dung chương trình</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Chọn một buổi để xem nội dung và làm việc.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="shrink-0 text-sm text-slate-500">{sessions.length} buổi</span>
                    {canEdit && (
                      <Button
                        variant="brand"
                        onClick={() => {
                          setLessonError('')
                          setEditingLesson({
                            number: Math.max(0, ...sessions.map((item) => item.number)) + 1,
                            title: '',
                            durationMin: curriculum.sessionDurationMin || 50,
                            objectives: [],
                            agenda: [],
                            materials: [],
                            lessonPlan: '',
                          })
                        }}
                      >
                        <Plus size={16} /> Thêm buổi
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3">
                  <Input
                    type="search"
                    aria-label="Tìm nội dung chương trình"
                    placeholder="Tìm tên buổi, mục tiêu, hoạt động…"
                    value={lessonSearch}
                    onChange={(event) => setLessonSearch(event.target.value)}
                    className="h-11 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                  />
                  {canEdit && (
                    <>
                      <span className="text-sm text-slate-500">
                        Đã chọn {selectedLessons.length}
                      </span>
                      <Button
                        variant="outline"
                        disabled={!selectedLessons.length || update.isPending}
                        onClick={() => {
                          setLessonError('')
                          setDeletingLesson(selectedLessons)
                        }}
                      >
                        <Trash2 size={15} /> Xóa đã chọn
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={!removable.length || update.isPending}
                        onClick={() => {
                          setLessonError('')
                          setDeletingLesson(removable)
                        }}
                      >
                        Xóa tất cả buổi chưa hoàn thành
                      </Button>
                    </>
                  )}
                </div>
                {canEdit && (
                  <p className="text-xs text-slate-500">
                    Buổi đã hoàn thành không thể xóa. Cần hủy lịch hẹn và thông báo cho khách hàng
                    trước khi xóa buổi còn lịch.
                  </p>
                )}
                {visibleSessions.length === 0 && sessions.length > 0 && (
                  <p className="p-5 text-sm text-slate-500">Không tìm thấy buổi phù hợp.</p>
                )}
                {sessions.length === 0 && (
                  <p className="rounded-xl bg-white p-6 text-sm text-slate-500">
                    Chương trình chưa có nội dung.
                  </p>
                )}
                <ol
                  role="region"
                  aria-label="Danh sách phiên điều trị"
                  tabIndex={0}
                  className="course-module-list focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                >
                  {visibleSessions.map((s) => (
                    <li
                      key={s.number}
                      className="group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-brand-300 focus-within:border-brand-300"
                    >
                      {canEdit && (
                        <div className="flex h-12 items-center justify-between px-4 pt-2">
                          <Checkbox
                            aria-label={`Chọn buổi ${s.number}`}
                            disabled={isDeletionBlocked(s.number)}
                            title={
                              isLessonCompleted(s.number)
                                ? 'Buổi đã hoàn thành, không thể xóa.'
                                : pendingAppointments(s.number).length
                                  ? 'Cần hủy lịch hẹn trước khi xóa buổi.'
                                  : undefined
                            }
                            checked={selectedLessons.includes(s.number)}
                            onCheckedChange={(checked) =>
                              setSelectedLessons((previous) =>
                                checked === true
                                  ? [...previous, s.number]
                                  : previous.filter((number) => number !== s.number),
                              )
                            }
                            className="h-4 w-4 accent-brand-600"
                          />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="opacity-100 transition-opacity [@media(hover:hover)]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                            aria-label={`Sửa buổi ${s.number}`}
                            onClick={() => {
                              setLessonError('')
                              setEditingLesson(s)
                            }}
                          >
                            <Pencil size={14} /> Sửa buổi
                          </Button>
                        </div>
                      )}
                      <Button
                        variant="ghost"
                        type="button"
                        onClick={() => openLesson(s.number)}
                        className="flex w-full flex-1 items-start gap-4 p-5 text-left transition-colors hover:bg-brand-50/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm font-semibold tabular-nums text-slate-600">
                          {isLessonCompleted(s.number) ? (
                            <CheckCircle2 size={18} />
                          ) : (
                            String(s.number).padStart(2, '0')
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="mb-1.5 block text-xs font-medium text-slate-400">
                            Buổi {s.number}
                          </span>
                          <span className="block text-[15px] font-semibold leading-relaxed text-slate-900">
                            {s.title.replace(/^Buổi\s+\d+\s*[—–:-]?\s*/i, '')}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            {s.durationMin || curriculum.sessionDurationMin} phút ·{' '}
                            {(s.agenda || []).length} hoạt động
                          </span>
                          <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                            Mở buổi <ChevronRight size={14} aria-hidden="true" />
                          </span>
                        </span>
                      </Button>
                      {appointments
                        .filter((item) => item.sessionNumber === s.number)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3 text-sm"
                          >
                            <span>
                              <Calendar size={14} className="mr-2 inline" />
                              {item.status === 'cancelled'
                                ? 'Đã hủy lịch'
                                : item.status === 'completed'
                                  ? 'Đã hoàn thành'
                                  : 'Có lịch hẹn'}
                              {item.scheduledAt
                                ? ` · ${new Date(item.scheduledAt).toLocaleString('vi-VN')}`
                                : ''}
                            </span>
                            {canEdit && ['scheduled', 'proposed'].includes(item.status) && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setCancelError('')
                                  setCancelReason('')
                                  setCancelAppointment(item)
                                }}
                              >
                                Hủy lịch hẹn
                              </Button>
                            )}
                          </div>
                        ))}
                    </li>
                  ))}
                </ol>
              </section>
            )}
            {showLesson && (
              <section
                aria-label="Buổi trị liệu đang mở"
                className="course-lesson min-w-0 space-y-5"
              >
                {!lesson ? (
                  <p>Chương trình chưa có nội dung.</p>
                ) : (
                  <>
                    <section className="cbt-surface p-6 sm:p-8">
                      <p className="text-xs font-semibold tracking-widest text-brand-700">
                        Buổi {lesson.number}
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold tracking-tight">{lesson.title}</h2>
                      <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                        <Clock size={15} /> {lesson.durationMin || curriculum.sessionDurationMin}{' '}
                        phút
                      </p>
                      <div
                        className="mt-6 flex flex-wrap gap-2 border-t border-slate-900/[0.06] pt-5"
                        role="group"
                        aria-label="Nội dung buổi"
                      >
                        {[
                          ['content', 'Nội dung trị liệu', FileText],
                          ['room', 'Phòng phiên', MessageCircle],
                          ['assignments', 'Bài tập trị liệu', BookOpen],
                        ].map(([id, label, Icon]) => (
                          <Button
                            variant="ghost"
                            key={id}
                            onClick={() => setTab(id)}
                            aria-pressed={tab === id}
                            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-brand-600 ${tab === id ? 'bg-brand-50 text-brand-800' : 'text-slate-500 hover:bg-slate-50'}`}
                          >
                            <Icon size={16} />
                            {label}
                          </Button>
                        ))}
                      </div>
                    </section>
                    {tab === 'content' && (
                      <>
                        {canEdit && !editingLesson && (
                          <Button
                            variant="outline"
                            onClick={() => {
                              setLessonError('')
                              setEditingLesson(lesson)
                            }}
                          >
                            <Pencil size={16} /> Sửa nội dung buổi này
                          </Button>
                        )}
                        {!editingLesson && (
                          <>
                            <LessonContent lesson={lesson} />
                            <LessonMaterials
                              key={lesson.number}
                              lesson={lesson}
                              courseId={curriculum.id}
                              therapist={therapist}
                            />
                          </>
                        )}
                      </>
                    )}
                    {tab === 'room' && (
                      <>
                        <section className="cbt-surface p-5">
                          <h3 className="flex items-center gap-2 font-semibold">
                            <Calendar size={17} /> Lịch hẹn của buổi
                          </h3>
                          {scheduled.length ? (
                            <Select value={appointment?.id || ''} onValueChange={setAppointmentId}>
                              <SelectTrigger
                                aria-label="Chọn lịch hẹn"
                                className="mt-3 min-h-12 rounded-xl bg-slate-50/80 text-left font-medium transition-colors active:bg-slate-100 motion-reduce:transition-none"
                              >
                                <SelectValue placeholder="Chọn lịch hẹn" />
                              </SelectTrigger>
                              <SelectContent className="rounded-xl shadow-lg origin-[var(--radix-select-content-transform-origin)] motion-reduce:animate-none">
                                {scheduled.map((s) => (
                                  <SelectItem
                                    key={s.id}
                                    value={s.id}
                                    className="min-h-11 rounded-lg"
                                  >
                                    {new Date(s.scheduledAt).toLocaleString('vi-VN')} ·{' '}
                                    {s.status === 'completed'
                                      ? 'Đã kết thúc'
                                      : s.status === 'cancelled'
                                        ? 'Đã hủy'
                                        : s.status === 'proposed'
                                          ? 'Chờ xác nhận'
                                          : 'Đã xác nhận'}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <p className="mt-3 text-sm text-slate-500">
                              Chưa có lịch hẹn. Phòng chat và cuộc gọi sẽ mở theo lịch tham vấn viên
                              đặt.
                            </p>
                          )}
                          {!therapist && appointment && (
                            <AppointmentResponse key={appointment.id} appointment={appointment} />
                          )}
                          {therapist && (
                            <Link
                              to={`/therapist/schedule?clientId=${encodeURIComponent(client.id)}&courseId=${encodeURIComponent(curriculum.id)}&sessionNumber=${lesson.number}`}
                              className="mt-4 inline-block text-sm font-semibold text-brand-700"
                            >
                              Tạo hoặc xem lịch hẹn →
                            </Link>
                          )}
                        </section>
                        {appointment &&
                          (user?.role === 'supervisor' ? (
                            <Link
                              className="cbt-surface block p-5 font-semibold text-brand-700"
                              to={`/supervisor/sessions/${encodeURIComponent(appointment.id)}`}
                            >
                              Thẩm tra chat, cuộc gọi và bản ghi của phiên →
                            </Link>
                          ) : (
                            <LearningSessionRoom key={appointment.id} sessionId={appointment.id} />
                          ))}
                      </>
                    )}
                    {tab === 'assignments' && user?.role === 'client' && !therapist ? (
                      <section aria-label="Bài tập của buổi" className="space-y-5">
                        <h3 className="text-lg font-semibold">Bài tập của bạn</h3>
                        {sessionAssignments.length === 0 ? (
                          <p className="text-sm text-slate-500">
                            Buổi này chưa có bài tập được giao.
                          </p>
                        ) : (
                          sessionAssignments.map((exercise) => (
                            <LessonWorksheet key={exercise.id} exercise={exercise} />
                          ))
                        )}
                      </section>
                    ) : tab === 'assignments' ? (
                      <section className="space-y-3 cbt-surface p-6">
                        <h3 className="font-semibold">Bài tập & chấm điểm của buổi</h3>
                        {therapist && (
                          <SubmissionInbox
                            key={`${curriculum.id}-${lesson.number}`}
                            clientId={client.id}
                            exerciseIds={sessionAssignments.map((a) => a.id)}
                          />
                        )}

                        {assignments
                          .filter((a) => scheduled.some((s) => s.id === a.sessionId))
                          .map((a) => (
                            <div key={a.id} className="rounded-xl bg-slate-50 p-4">
                              <p className="font-medium">{a.title}</p>
                              <p className="mt-1 text-sm text-slate-500">
                                {a.gradeScore != null
                                  ? `${a.gradeScore}%`
                                  : a.status === 'submitted'
                                    ? 'Đã nộp'
                                    : 'Chờ hoàn thành'}
                                {a.dueDate ? ` · Hạn ${a.dueDate}` : ''}
                              </p>
                              {therapist && (
                                <div className="mt-3">
                                  <AssignedExerciseActions exercise={a} />
                                </div>
                              )}
                            </div>
                          ))}
                        {!assignments.some((a) => scheduled.some((s) => s.id === a.sessionId)) && (
                          <p className="text-sm text-slate-500">Chưa giao bài cho buổi này.</p>
                        )}
                        {therapist && (
                          <div className="space-y-4 border-t pt-4">
                            <Button variant="brand" onClick={() => setComposing(true)}>
                              Giao bài tập
                            </Button>
                            <Dialog
                              open={composing}
                              onOpenChange={(open) => {
                                if (!assigning) setComposing(open)
                              }}
                            >
                              <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
                                <DialogHeader>
                                  <DialogTitle>Giao bài tập · Buổi {lesson.number}</DialogTitle>
                                  <DialogDescription>
                                    Viết hướng dẫn và giao bài nộp tệp cho{' '}
                                    {client.nickname || 'khách hàng'}.
                                  </DialogDescription>
                                </DialogHeader>
                                <div className="block text-sm font-medium">
                                  Hạn nộp (để trống nếu không giới hạn)
                                  <DatePicker
                                    value={dueDate}
                                    onChange={setDueDate}
                                    label="Chọn hạn nộp"
                                  />
                                </div>
                                <label className="flex items-center gap-2 text-sm">
                                  <Checkbox
                                    checked={allowLateSubmission}
                                    onCheckedChange={(checked) =>
                                      setAllowLateSubmission(checked === true)
                                    }
                                  />{' '}
                                  Cho phép nộp trễ
                                </label>
                                {assignmentError && (
                                  <p role="alert" className="text-sm text-red-600">
                                    {assignmentError}
                                  </p>
                                )}
                                <div className="space-y-3 rounded-xl border p-4">
                                  <h4 className="font-semibold">Yêu cầu bài nộp</h4>
                                  <p className="text-sm text-slate-500">
                                    Chọn worksheet có cấu trúc trong catalog giáo trình, hoặc tự
                                    viết bài nộp tệp. Hạn nộp tính đến 23:59 ngày đã chọn (giờ Việt
                                    Nam).
                                  </p>
                                  {/**
                                   * Catalog worksheet giáo trình — nguồn duy nhất, không hardcode
                                   * danh sách. Chọn một worksheet sẽ điền sẵn tên + hướng dẫn và
                                   * lưu kèm ảnh chụp (snapshot) để bài nộp luôn truy được về đúng
                                   * worksheet đã giao.
                                   */}
                                  <div className="space-y-2">
                                    <p className="text-sm font-medium">Worksheet giáo trình</p>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setShowAllWorksheets((current) => !current)}
                                    >
                                      {showAllWorksheets
                                        ? 'Chỉ xem bài liên quan đến buổi này'
                                        : 'Xem toàn bộ kho bài tập'}
                                    </Button>
                                    {!showAllWorksheets && relatedHandouts.length === 0 && (
                                      <p className="text-sm text-slate-500">
                                        Chưa có liên kết worksheet cho buổi này. Bạn có thể mở toàn
                                        bộ kho hoặc giao bài tùy chỉnh.
                                      </p>
                                    )}
                                    {catalog.length === 0 ? (
                                      <p className="text-sm text-slate-500">
                                        Chưa có worksheet nào trong catalog. Bạn vẫn có thể giao bài
                                        nộp tệp.
                                      </p>
                                    ) : (
                                      <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-2">
                                        {visibleHandouts.map((handout) => {
                                          const isSelected = handout.id === selectedHandoutId
                                          const hasFields = Boolean(buildWorksheetSnapshot(handout))
                                          return (
                                            <button
                                              key={handout.id}
                                              type="button"
                                              aria-pressed={isSelected}
                                              onClick={() => {
                                                setSelectedHandoutId(isSelected ? '' : handout.id)
                                                const snapshot = buildWorksheetSnapshot(handout)
                                                if (snapshot) {
                                                  setWorksheetTitle(handout.title)
                                                  setWorksheetDescription(handout.description || '')
                                                }
                                              }}
                                              className={`w-full rounded-md border p-3 text-left transition-colors ${
                                                isSelected
                                                  ? 'border-brand-600 bg-brand-50'
                                                  : 'border-slate-200 bg-white hover:bg-slate-50'
                                              }`}
                                            >
                                              <span className="block text-sm font-medium text-slate-900">
                                                {handout.title}
                                              </span>
                                              {handout.source && (
                                                <span className="mt-1 block text-xs text-slate-500">
                                                  Nguồn: {withoutBookPages(handout.source)}
                                                </span>
                                              )}
                                              {!hasFields && (
                                                <span className="mt-1 block text-xs text-amber-700">
                                                  Chưa có câu hỏi — bài nộp sẽ là tệp.
                                                </span>
                                              )}
                                            </button>
                                          )
                                        })}
                                      </div>
                                    )}
                                    {selectedHandoutId && (
                                      <button
                                        type="button"
                                        className="text-sm text-slate-600 underline"
                                        onClick={() => setSelectedHandoutId('')}
                                      >
                                        Bỏ chọn worksheet — giao bài tự do
                                      </button>
                                    )}
                                  </div>
                                  <label htmlFor="worksheet-title" className="block text-sm">
                                    Tên bài tập
                                    <Input
                                      id="worksheet-title"
                                      maxLength={500}
                                      className="mt-1"
                                      value={worksheetTitle}
                                      onChange={(e) => setWorksheetTitle(e.target.value)}
                                    />
                                  </label>
                                  <label htmlFor="worksheet-description" className="block text-sm">
                                    Hướng dẫn làm bài
                                    <Textarea
                                      id="worksheet-description"
                                      maxLength={2000}
                                      className="mt-1 min-h-24"
                                      value={worksheetDescription}
                                      onChange={(e) => setWorksheetDescription(e.target.value)}
                                    />
                                  </label>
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
                                  <AssignmentRubricEditor
                                    value={worksheetRubric}
                                    onChange={setWorksheetRubric}
                                  />
                                  <Button
                                    disabled={
                                      materialsUploading ||
                                      !worksheetTitle.trim() ||
                                      !appointment ||
                                      assigning ||
                                      worksheetRubric.some((c) => !c.label.trim())
                                    }
                                    onClick={async () => {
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
                                        setComposing(false)
                                        setWorksheetTitle('')
                                        setWorksheetDescription('')
                                        setWorksheetRubric([])
                                        setWorksheetMaterials([])
                                        setSelectedHandoutId('')
                                      } catch (error) {
                                        setAssignmentError(error.message)
                                      } finally {
                                        setAssigning(false)
                                      }
                                    }}
                                  >
                                    {assigning ? 'Đang giao…' : 'Giao bài tập'}
                                  </Button>
                                  {!appointment && (
                                    <p className="text-sm text-slate-500">
                                      Tạo lịch hẹn của buổi trước khi giao bài tập.
                                    </p>
                                  )}
                                </div>
                              </DialogContent>
                            </Dialog>
                          </div>
                        )}
                      </section>
                    ) : null}
                  </>
                )}
                <CourseLessonNavigation
                  sessions={sessions}
                  selectedNumber={lesson?.number}
                  onSelect={openLesson}
                  onOverview={openOverview}
                />
              </section>
            )}
          </div>
          <aside className="course-support-rail" aria-label="Tiến độ và lịch chương trình">
            <section className="cbt-surface p-5">
              <h2 className="font-semibold">Tiến độ lộ trình</h2>
              <p className="mt-2 text-sm text-slate-600">
                {enrollment.progress}% hoàn thành · {sessions.length} buổi
              </p>
              <Progress
                className="mt-4"
                value={enrollment.progress}
                aria-label="Tiến độ hành trình"
              />
              <p className="mt-3 text-sm text-slate-600">
                Thực hành theo nhịp phù hợp với bạn và hướng dẫn của tham vấn viên.
              </p>
            </section>
            <section className="cbt-surface p-5">
              <h2 className="font-semibold">Lịch hẹn tiếp theo</h2>
              {appointments
                .filter(
                  (a) =>
                    ['scheduled', 'proposed'].includes(a.status) &&
                    new Date(a.scheduledAt).getTime() >= viewedAt,
                )
                .sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt))
                .slice(0, 1)
                .map((a) => (
                  <div key={a.id} className="mt-3 text-sm">
                    <p className="font-medium">Buổi {a.sessionNumber}</p>
                    <p className="mt-1 text-slate-600">
                      {new Date(a.scheduledAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                ))}
              <p className="mt-3 text-sm text-slate-500">
                Theo dõi và xác nhận thời gian cùng tham vấn viên trong tin nhắn.
              </p>
              {
                <Button
                  variant="outline"
                  className="mt-4 w-full"
                  disabled={
                    createChat.isPending || (therapist ? !client.id : !enrollment.counselorId)
                  }
                  onClick={openCompanionChat}
                >
                  {createChat.isPending
                    ? 'Đang mở cuộc trò chuyện…'
                    : 'Trao đổi với người đồng hành'}
                </Button>
              }
              {chatError && (
                <p role="alert" className="mt-2 text-sm text-rose-700">
                  {chatError}
                </p>
              )}
            </section>
          </aside>
        </div>
      )}
      {editing && (
        <CourseEditorModal
          open={editing}
          onClose={() => setEditing(false)}
          course={fromCurriculumApi({ ...curriculum, sessions })}
          onSave={async (patch) => {
            await update.mutateAsync({ id: curriculum.id, patch })
            setEditing(false)
          }}
        />
      )}
    </div>
  )
}

function LessonContent({ lesson }) {
  return (
    <div className="space-y-5">
      <SessionModuleList moduleIds={lesson.moduleIds || []} />
      <section className="cbt-surface p-6 sm:p-8">
        <h3 className="font-semibold">Mục tiêu phiên điều trị</h3>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-600">
          {lesson.objectives.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      </section>
      <section className="cbt-surface p-6 sm:p-8">
        <h3 className="font-semibold">Các hoạt động điều trị</h3>
        <ol className="mt-4 space-y-3">
          {lesson.agenda.map((a, i) => (
            <li key={i} className="flex gap-4 rounded-xl bg-slate-50 p-4 text-sm">
              <span className="font-semibold text-brand-700">{String(i + 1).padStart(2, '0')}</span>
              <span>{typeof a === 'string' ? a : a.item}</span>
            </li>
          ))}
        </ol>
      </section>
      <section className="cbt-surface p-6 sm:p-8">
        <h3 className="mb-5 font-semibold">Kế hoạch can thiệp & hướng dẫn</h3>
        {lesson.lessonPlan ? (
          <div
            className="article-content"
            dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(lesson.lessonPlan) }}
          />
        ) : (
          <p className="text-sm text-slate-500">Kế hoạch can thiệp đang được chuẩn bị.</p>
        )}
      </section>
    </div>
  )
}
