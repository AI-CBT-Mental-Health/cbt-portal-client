import { ArrowLeft, CalendarClock, ClipboardCheck, Pencil, UserRound } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import { useGradeSubmission } from '../data/useSubmissions'
import { useAssignmentWork } from '../data/useTherapistAssignments'
import {
  assignmentBackHref,
  isOverdue,
  statusLabelOf,
  statusVariantOf,
} from '../domain/therapistAssignmentDomain'

import { SubmissionDetail } from './SubmissionInbox'
import { VersionedSubmissionReview } from './VersionedSubmissionReview'

import { Badge, Button, EditorialEmpty } from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { formatDate, formatDateTime } from '@/core/format'
import { sanitizeArticleHtml } from '@/features/articles/domain/articleContent'
import { withoutBookPages } from '@/features/curricula/domain/bookDisplay'
import { AssignmentMaterials } from '@/features/curricula/ui/AssignmentMaterials'

/**
 * @file Trang **xem và chấm** một bài thực hành của tham vấn viên.
 *
 * Route: `/therapist/assignments/:exerciseId`
 *
 * ## Vì sao là route riêng
 *
 * Trang danh sách (`TherapistAssignmentLibrary`) chỉ trả lời câu "bài nào đang
 * chờ tôi". Việc chấm bài lại cần bề rộng thật: bảng worksheet nhiều cột, khung
 * xem tệp (pdf/office/video), tiêu chí chấm theo phiên bản, và ô nhận xét — nhồi
 * tất cả vào một cột phải của list là lý do giao diện cũ không dùng được.
 *
 * Cùng lý do với `ClientAssignmentWorkPage` (phía thân chủ) và
 * `AssignmentEditorPage` (sửa đề bài): việc nặng thì có trang riêng, URL riêng
 * để tải lại / mở từ thông báo / quay lại vẫn đúng ngữ cảnh.
 *
 * ## Dữ liệu
 *
 * `GET /exercises/:id/work` trả đề bài + mọi phiên bản bài nộp + tiêu chí chấm
 * + danh sách tệp. Toàn bộ phần chấm (chọn lần nộp, điểm theo tiêu chí, nhận
 * xét, lưu nháp/công bố/yêu cầu sửa) nằm trong `VersionedSubmissionReview` —
 * trang này chỉ lo khung trang và đề bài.
 */
export function TherapistAssignmentDetailPage() {
  const { exerciseId } = useParams()
  const [searchParams] = useSearchParams()
  const from = searchParams.get('from')
  const backHref = assignmentBackHref(from)

  const work = useAssignmentWork(exerciseId)

  const assignment = work.data?.assignment ?? null
  const versions = work.data?.versions ?? []
  const latest = versions.reduce((a, b) => (!a || b.version > a.version ? b : a), null)
  const clientName = assignment?.clientName || 'Thân chủ'
  const sessionNumber = assignment?.sessionNumber ?? null
  const status = assignment?.status ?? 'assigned'
  const exercise = { status, gradeScore: assignment?.gradeScore ?? null }

  /** Link sang trang sửa đề bài — chỉ dựng được khi biết chương trình của buổi. */
  const editHref =
    assignment?.clientId && assignment?.courseId
      ? `/therapist/clients/${encodeURIComponent(assignment.clientId)}/courses/${encodeURIComponent(
          assignment.courseId,
        )}/assignments/${encodeURIComponent(assignment.id)}/edit${
          sessionNumber ? `?sessionNumber=${sessionNumber}` : ''
        }`
      : null

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-6 sm:py-8">
      <Link
        to={backHref}
        className="inline-flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Danh sách bài thực hành
      </Link>

      {work.isLoading ? (
        <EditorialEmpty eyebrow="Đang tải" message="Đang mở bài thực hành." />
      ) : work.error ? (
        <EditorialEmpty
          eyebrow="Không mở được bài"
          message={work.error.message || 'Bài tập có thể đã bị thu hồi hoặc bạn không phụ trách thân chủ này.'}
          cta={
            <Button variant="tinted" size="sm" onClick={() => work.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : !assignment ? (
        <EditorialEmpty
          eyebrow="Không tìm thấy bài tập"
          message="Bài tập có thể đã bị thu hồi. Quay lại danh sách để chọn bài khác."
        />
      ) : (
        <>
          <header className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-brand-700">
                {sessionNumber != null ? `Buổi ${sessionNumber} · ` : ''}Bài thực hành
              </p>
              {isOverdue({ status, dueDate: assignment.dueDate }) && (
                <Badge variant="danger">Quá hạn</Badge>
              )}
              <Badge variant={statusVariantOf(exercise)}>{statusLabelOf(exercise)}</Badge>
            </div>

            <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
              {withoutBookPages(assignment.title)}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <UserRound size={15} aria-hidden="true" />
                {clientName}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock size={15} aria-hidden="true" />
                {assignment.dueDate
                  ? `Hạn nộp ${formatDate(assignment.dueDate)} · 23:59`
                  : 'Không giới hạn hạn nộp'}
              </span>
              {latest?.submittedAt && (
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardCheck size={15} aria-hidden="true" />
                  Nộp lần {latest.version} · {formatDateTime(latest.submittedAt)}
                </span>
              )}
            </div>

            {editHref && (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" asChild>
                  <Link to={editHref}>
                    <Pencil size={15} aria-hidden="true" />
                    Sửa đề bài
                  </Link>
                </Button>
              </div>
            )}
          </header>

          {assignment.description && (
            <section
              aria-label="Đề bài"
              className="cbt-surface p-5 text-sm leading-relaxed text-slate-700"
            >
              <h2 className="mb-2 text-xs font-semibold text-slate-500">Hướng dẫn làm bài</h2>
              <div
                className="article-content whitespace-pre-wrap break-words"
                dangerouslySetInnerHTML={{
                  __html: withoutBookPages(sanitizeArticleHtml(assignment.description)),
                }}
              />
            </section>
          )}

          <AssignmentMaterials materials={assignment.materials ?? []} />

          <VersionedSubmissionReview
            key={assignment.id}
            exerciseId={assignment.id}
            legacy={
              <LegacyGradingPane
                assignment={assignment}
                clientName={clientName}
                status={status}
              />
            }
          />
        </>
      )}
    </div>
  )
}

/**
 * Giao diện chấm cho bài nộp **một lượt** (đường nộp cũ trước khi có
 * `exercise_versions`): chỉ có `answer` + `gradeScore` trên chính bài tập.
 *
 * `VersionedSubmissionReview` tự rơi về đây khi `/work` trả `versions: []`.
 * Dựng lại đúng shape mà `SubmissionDetail` cần và gọi `POST /exercises/:id/grade`
 * — vẫn giữ nguyên hành vi chấm cũ, chỉ đổi chỗ hiển thị (trang riêng thay vì
 * cột hẹp bên phải danh sách).
 */
function LegacyGradingPane({ assignment, clientName, status }) {
  const grade = useGradeSubmission()

  if (!assignment.answer) {
    return (
      <EditorialEmpty
        icon={ClipboardCheck}
        eyebrow="Chưa có bài nộp"
        message={`${clientName} chưa nộp bài này. Bạn có thể xem lại đề bài phía trên và nhắc thân chủ trong buổi tới.`}
      />
    )
  }

  const { handoutId = null, ...formData } = assignment.answer
  const submission = {
    id: assignment.id,
    client: clientName,
    clientId: assignment.clientId,
    sessionId: assignment.sessionId,
    sessionNumber: assignment.sessionNumber,
    handoutId,
    title: assignment.title,
    submittedAt: assignment.submittedAt,
    status: status === 'graded' ? 'graded' : 'pending',
    formData,
    ...(status === 'graded'
      ? { score: assignment.gradeScore ?? 0, feedback: assignment.gradeFeedback ?? '' }
      : {}),
  }

  return (
    <SubmissionDetail
      key={assignment.id}
      submission={submission}
      isSaving={grade.isPending}
      onSave={(item, score, feedback) =>
        grade.mutate(
          { id: item.id, score, feedback },
          {
            onSuccess: () => notify.success(`Đã chấm ${score}/100 cho ${clientName}`),
            onError: () => notify.error('Không lưu được điểm. Vui lòng thử lại.'),
          },
        )
      }
    />
  )
}
