import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  Edit,
  Eye,
  FileQuestion,
  Layers,
  ListChecks,
  Target,
  Users,
} from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { CourseEditorModal } from '@/components/curriculum/course-editor-modal'
import { cloneUploads } from '@/core/storage/cloneUploads'
import { useCurriculum } from '@/features/curricula/data/useCurricula'
import { useCloneCurriculum, useMyCurricula, useUpdateCurriculum } from '@/features/curricula/data/useMyCurricula'
import { useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useQuizAssignment } from '@/features/quiz/data/useQuizAssignment'
import { QuizAssignmentDialog } from '@/features/quiz/ui/QuizAssignmentDialog'
import { useToastStore } from '@/app/providers/toastStore'

const SEVERITY_LABEL = {
  none: 'Không',
  mild: 'Nhẹ',
  moderate: 'Trung bình',
  'moderately-severe': 'TB-Nặng',
  severe: 'Nặng',
}

const SEVERITY_VARIANT = {
  none: 'success',
  mild: 'success',
  moderate: 'warning',
  'moderately-severe': 'warning',
  severe: 'high',
}

/**
 * @file TherapistCourseDetailPage — curriculum detail view.
 *
 * Cùng component dùng cho cả Library ("Xem chi tiết") và My Courses ("Quản lý").
 * Khi curriculum có status = "active", page render thêm "Quản lý" tab.
 */
export function TherapistCourseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: libraryCurriculum, isLoading } = useCurriculum(id)
  const { data: mineData } = useMyCurricula()
  const { mutate: clone, isPending: isCloning } = useCloneCurriculum()
  const { mutate: updateCourse, isPending: isSaving } = useUpdateCurriculum()
  const [view, setView] = useState('overview')
  const [quizDialogOpen, setQuizDialogOpen] = useState(false)
  const [quizDialogSession, setQuizDialogSession] = useState(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const { data: quizData } = useQuizzes()
  const { handleQuizSubmit } = useQuizAssignment()
  const assignments = quizData?.assignments || []
  const myAssignments = assignments.filter((a) => a.courseId === id)
  const push = useToastStore((s) => s.push)

  // Bản của tôi được ưu tiên: cùng id xuất hiện ở cả thư viện lẫn "khóa của
  // tôi" thì bản sửa được là bản cần hiển thị (khóa thư viện là read-only).
  const myCourses = mineData?.curricula || []
  const myMatch = myCourses.find((c) => c.id === id)
  const curriculum = myMatch || libraryCurriculum

  const handleClone = async () => {
    if (!libraryCurriculum) return
    push('info', 'Đang sao chép tài liệu mẫu…')
    try {
      const course = await new Promise((resolve, reject) => {
        clone(libraryCurriculum, { onSuccess: resolve, onError: reject })
      })
      // Tài liệu mẫu được nhân bản ở IndexedDB (bất đồng bộ) — báo ngay rồi báo
      // lại khi xong để người dùng biết đủ bao nhiêu tệp sang khoá của mình.
      const { cloned, failed } = await cloneUploads(
        'template',
        libraryCurriculum.id,
        'course',
        course.id,
      )
      push(
        failed > 0 ? 'warning' : 'success',
        failed > 0
          ? `Đã clone khóa học. Sao chép ${cloned} tài liệu, ${failed} tệp không tải được.`
          : `Đã clone khóa học cùng ${cloned} tài liệu mẫu.`,
      )
      // Sang bản clone (id do BE sinh) để thấy ngay bản sửa được.
      navigate(`/therapist/courses/${course.id}`)
    } catch (err) {
      push('danger', err?.message || 'Không clone được khóa học.')
    }
  }

  /**
   * Lưu thay đổi từ CourseEditorModal xuống DB.
   *
   * Chỉ my-course mới sửa được — bản trong thư viện là read-only (nút Clone).
   * Trả về Promise để modal đóng sau khi ghi thành công và giữ nguyên nội dung
   * đã nhập nếu API trả lỗi.
   */
  const handleSaveCourse = (patch) =>
    new Promise((resolve, reject) => {
      if (!myMatch) {
        reject(new Error('Chỉ khóa học của bạn mới sửa được. Hãy clone về trước.'))
        return
      }
      updateCourse(
        { id: myMatch.id, patch: { ...myMatch, ...patch } },
        {
          onSuccess: (updated) => {
            push('success', `Đã lưu "${updated.title}".`)
            resolve(updated)
          },
          onError: (err) => {
            push('danger', err?.message || 'Không lưu được — thử tải lại trang.')
            reject(err)
          },
        },
      )
    })

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="cbt-skeleton h-32 rounded-2xl" />
        <div className="cbt-skeleton h-64 rounded-2xl" />
      </div>
    )
  }

  if (!curriculum) {
    return (
      <div className="space-y-4">
        <Link
          to="/therapist/courses"
          className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] hover:text-brand-600"
        >
          <ArrowLeft className="h-4 w-4" /> Quay lại danh sách
        </Link>
        <Card>
          <CardContent className="p-8 text-center">
            <h3 className="text-lg font-bold">Không tìm thấy giáo trình</h3>
            <p className="mt-2 text-sm text-[var(--color-muted)]">
              Giáo trình với ID <code>{id}</code> không tồn tại hoặc đã bị xóa.
            </p>
            <Button variant="brand" className="mt-4">
              <Link to="/therapist/courses">Về trang khóa học</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const isMyCourse = !!myMatch
  const sessions = curriculum.sessions || []

  return (
    <div className="space-y-6">
      {/* Back link */}
      <Link
        to="/therapist/courses"
        className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Quay lại danh sách
      </Link>

      {/* Header card */}
      <Card className="overflow-hidden">
        <div className="h-1.5 bg-eduwell" />
        <CardContent className="space-y-4 p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">
                  <Layers className="mr-1 h-3 w-3" />
                  {curriculum.shortTitle || curriculum.title}
                </Badge>
                {isMyCourse && <Badge variant="success">Đang mở</Badge>}
                <Badge variant="brand">
                  {SEVERITY_LABEL[curriculum.minSeverity]} → {SEVERITY_LABEL[curriculum.maxSeverity]}
                </Badge>
              </div>
              <h2 className="mt-2 text-2xl font-bold leading-tight">{curriculum.title}</h2>
              <p className="mt-2 text-sm text-[var(--color-muted)]">{curriculum.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {isMyCourse ? (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setQuizDialogSession(null)
                      setQuizDialogOpen(true)
                    }}
                  >
                    <FileQuestion className="h-4 w-4" /> Tạo bài tập
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setEditorOpen(true)}>
                    <Edit className="h-4 w-4" /> Chỉnh sửa
                  </Button>
                  <Button variant="brand" size="sm" onClick={() => setQuizDialogOpen(true)}>
                    <Users className="h-4 w-4" /> Quản lý học viên
                  </Button>
                </>
              ) : (
                <Button
                  variant="brand"
                  size="sm"
                  onClick={handleClone}
                  disabled={isCloning || !libraryCurriculum}
                >
                  <Copy className="h-4 w-4" /> {isCloning ? 'Đang clone…' : 'Clone về của tôi'}
                </Button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
            <Metric label="Số buổi" value={curriculum.sessionCount} />
            <Metric label="Phút / buổi" value={`${curriculum.sessionDurationMin}'`} />
            <Metric label="Format" value={curriculum.format === 'video' ? 'Video' : 'In-person'} />
            <Metric label="Source" value={curriculum.source?.split('—')[0]?.trim() || '—'} small />
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <span className="text-xs font-semibold text-[var(--color-muted)]">Techniques:</span>
            {curriculum.techniques?.map((t) => (
              <Badge key={t} variant="brand">
                {t}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--color-border)]">
        {[
          { id: 'overview', label: 'Tổng quan', icon: Eye },
          { id: 'sessions', label: `Sessions (${sessions.length})`, icon: ListChecks },
          { id: 'audience', label: 'Đối tượng', icon: Target },
        ].map((t) => {
          const Icon = t.icon
          const active = view === t.id
          return (
            <button
              key={t.id}
              onClick={() => setView(t.id)}
              className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-medium transition ${
                active
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-900'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          )
        })}
      </div>

      {view === 'overview' && <OverviewTab curriculum={curriculum} assignments={myAssignments} />}
      {view === 'sessions' && (
        <SessionsTab
          sessions={sessions}
          onAssignQuiz={(session) => {
            setQuizDialogSession(session)
            setQuizDialogOpen(true)
          }}
          assignments={myAssignments}
        />
      )}
      {view === 'audience' && <AudienceTab curriculum={curriculum} />}

      {/* Quiz assignment dialog */}
      <QuizAssignmentDialog
        open={quizDialogOpen}
        onClose={() => setQuizDialogOpen(false)}
        courseContext={{
          title: curriculum.title,
          courseId: curriculum.id,
          sessions: quizDialogSession ? [quizDialogSession] : sessions,
        }}
        onSubmit={handleQuizSubmit}
      />

      {/* BUG P0 đã sửa: nút "Chỉnh sửa" trước đây không có onClick. */}
      <CourseEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        course={curriculum}
        onSave={handleSaveCourse}
      />
    </div>
  )
}

function Metric({ label, value, small }) {
  return (
    <div>
      <div className="text-xs text-[var(--color-muted)]">{label}</div>
      <div className={`font-bold text-brand-700 ${small ? 'text-xs' : 'text-base'}`}>{value}</div>
    </div>
  )
}

function OverviewTab({ curriculum }) {
  return (
    <div className="cbt-stagger grid gap-4 md:grid-cols-2">
      <Card>
        <CardContent className="space-y-3 p-5">
          <SectionHeading eyebrow="Mục tiêu" title="Kết quả mong đợi" />
          <ul className="space-y-2 text-sm">
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>
                Giảm triệu chứng trầm cảm / lo âu từ <strong>{SEVERITY_LABEL[curriculum.maxSeverity]}</strong> xuống{' '}
                {SEVERITY_LABEL[curriculum.minSeverity]}.
              </span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>Học viên nắm vững {curriculum.techniques?.length || 0} kỹ thuật CBT cốt lõi.</span>
            </li>
            <li className="flex gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              <span>Tự quản lý sau điều trị với Relapse Prevention Plan.</span>
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <SectionHeading eyebrow="Nội dung" title={`${curriculum.sessions?.length || 0} buổi`} />
          <div className="space-y-2">
            {curriculum.sessions?.slice(0, 4).map((s) => (
              <div key={s.number} className="flex items-start gap-3 rounded-lg bg-brand-50 p-2 text-sm">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-eduwell text-xs font-bold text-white">
                  {s.number}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate font-semibold">{s.title}</div>
                  <div className="text-xs text-[var(--color-muted)]">{s.durationMin} phút</div>
                </div>
              </div>
            ))}
            {curriculum.sessions?.length > 4 && (
              <p className="text-center text-xs text-[var(--color-muted)]">
                + {curriculum.sessions.length - 4} buổi nữa — xem tab Sessions.
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function SessionsTab({ sessions, onAssignQuiz, assignments }) {
  if (!sessions.length) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-[var(--color-muted)]">
          Chưa có sessions nào.
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="cbt-stagger space-y-3">
      {sessions.map((s) => {
        const sessionAssignments = (assignments || []).filter((a) => a.sessionId === s.number)
        return (
          <Card key={s.number} className="border-l-4 border-brand-300">
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-eduwell font-bold text-white">
                    {s.number}
                  </div>
                  <div>
                    <h3 className="text-base font-bold">{s.title}</h3>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {s.durationMin} phút
                      </span>
                      <span>{s.agenda?.length || 0} agenda items</span>
                      {sessionAssignments.length > 0 && (
                        <Badge variant="success" className="text-[10px]">
                          {sessionAssignments.length} bài tập đã giao
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>
                {onAssignQuiz && (
                  <Button
                    variant="brand"
                    size="sm"
                    onClick={() => onAssignQuiz(s)}
                  >
                    <FileQuestion className="h-4 w-4" /> Giao bài tập
                  </Button>
                )}
              </div>

              {s.objectives?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-[var(--color-muted)]">Objectives</div>
                  <ul className="mt-1 space-y-1 text-sm">
                    {s.objectives.map((o, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="text-brand-500">•</span>
                        <span>{o}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {s.agenda?.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-[var(--color-muted)]">Agenda</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {s.agenda.map((a, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700"
                      >
                        {a.item} <span className="font-bold">({a.minutes}m)</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Bài tập KHÔNG nằm trong giáo trình — chỉ liệt kê những bài bác sĩ
                  đã giao riêng cho bệnh nhân ở buổi này. Xem
                  `src/features/treatment/domain/homeworkPolicy.js`. */}

              {/* Session assignments list */}
              {sessionAssignments.length > 0 && (
                <div className="border-t pt-2">
                  <div className="text-xs font-semibold text-[var(--color-muted)]">
                    Bài tập đã giao ({sessionAssignments.length})
                  </div>
                  <div className="mt-1 space-y-1">
                    {sessionAssignments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-md bg-brand-50/50 p-2 text-xs"
                      >
                        <span className="font-semibold">{a.quizTitle}</span>
                        <Badge
                          variant={
                            a.status === 'completed'
                              ? 'success'
                              : a.status === 'overdue'
                                ? 'danger'
                                : 'info'
                          }
                          className="text-[10px]"
                        >
                          {a.status === 'completed'
                            ? `Hoàn thành ${a.score}%`
                            : a.status === 'overdue'
                              ? 'Quá hạn'
                              : a.status === 'in_progress'
                                ? 'Đang làm'
                                : 'Đã giao'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

function AudienceTab({ curriculum }) {
  const specialty = curriculum.targetSpecialty || []
  const population = curriculum.populationSuitability || []
  const populationLabel = {
    adults: 'Người lớn',
    older_adults: 'Người cao tuổi',
    telehealth_ok: 'Telehealth phù hợp',
    comorbidity_ok: 'Có đồng bệnh',
    adolescents: 'Vị thành niên',
  }
  return (
    <div className="cbt-stagger grid gap-4 md:grid-cols-2">
      <Card>
        <CardContent className="space-y-3 p-5">
          <SectionHeading eyebrow="Đối tượng" title="Chuyên khoa mục tiêu" />
          <div className="flex flex-wrap gap-2">
            {specialty.map((s) => (
              <Badge key={s} variant="brand">
                {s}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 p-5">
          <SectionHeading eyebrow="Quần thể" title="Phù hợp với" />
          <div className="flex flex-wrap gap-2">
            {population.map((p) => (
              <Badge key={p} variant={SEVERITY_VARIANT[p === 'telehealth_ok' ? 'mild' : 'moderate']}>
                {populationLabel[p] || p}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}