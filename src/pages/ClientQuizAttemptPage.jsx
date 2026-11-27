/**
 * @file ClientQuizAttemptPage — Client làm 1 quiz cụ thể từ assignment.
 *
 * Luồng: `GET /quizzes/assignments` tìm assignment → `GET /quizzes/:id` lấy câu
 * hỏi (BE đã che đáp án) → làm bài → `POST /quizzes/submit` để BE chấm điểm.
 *
 * VÌ SAO KHÔNG CHẤM Ở CLIENT: trước đây `gradeQuiz` chạy trong trình duyệt
 * bằng đáp án đã nằm sẵn trong `quiz.questions` — bệnh nhân chỉ cần mở
 * DevTools là thấy đáp án và tự chấm 100%. Nay BE chấm và tự quyết định
 * `passed`, client chỉ nhận kết quả.
 */
import { AlertCircle, ArrowLeft, Loader2, SearchX } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'

import { toast } from '@/app/providers/toastStore'
import { Button } from '@/components/ui/button'
import { useAssignmentDetail, useQuizDetail, useSubmitQuiz } from '@/features/quiz/data/useQuizzes'
import { toPlayerQuestions } from '@/features/quiz/domain/publicQuestion'
import { QuizPlayer } from '@/features/quiz/ui/QuizPlayer'

/** Centered status surface for the error and not-found states. */
function QuizStatusCard({ icon: Icon, tone, title, message, onBack }) {
  return (
    <section className="cbt-surface ed-rise mx-auto max-w-md p-8 text-center">
      <span
        className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${tone}`}
        aria-hidden="true"
      >
        <Icon className="h-8 w-8" strokeWidth={1.75} />
      </span>
      <h1 className="mt-5 text-balance text-2xl font-bold tracking-[-0.02em] text-slate-900">
        {title}
      </h1>
      <p className="mt-2 text-pretty text-[15px] leading-relaxed text-slate-600">{message}</p>
      <Button
        variant="brand"
        onClick={onBack}
        className="mt-6 min-h-11 gap-1.5 rounded-full px-6 text-[17px] font-semibold"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Về danh sách
      </Button>
    </section>
  )
}

export function ClientQuizAttemptPage({ assignmentId: embeddedAssignmentId, onBack } = {}) {
  const { assignmentId: routeAssignmentId } = useParams()
  const assignmentId = embeddedAssignmentId || routeAssignmentId
  const navigate = useNavigate()

  const { data: assignmentData, isLoading, error } = useAssignmentDetail(assignmentId)
  const assignment = assignmentData?.assignment || null

  const { data: quizData, isLoading: quizLoading } = useQuizDetail(assignment?.quizId)
  const submit = useSubmitQuiz()

  // Kết quả BE trả về — `QuizPlayer` chỉ chuyển sang màn hình điểm khi có
  // giá trị này. Giữ trong state thay vì đọc từ mutation vì `mutate` chạy 1 lần,
  // còn component có thể render lại nhiều lần.
  const [result, setResult] = useState(null)
  const [openedAt] = useState(() => Date.now())

  const quiz = useMemo(() => {
    if (!quizData?.quiz) return null
    // BE trả phần đặc thù của câu hỏi trong `payload`; các Player đọc ở cấp
    // câu nên phải gộp lại trước khi render.
    return { ...quizData.quiz, questions: toPlayerQuestions(quizData.questions) }
  }, [quizData])

  const handleComplete = useCallback(
    (/** @type {Record<string, unknown>} */ answers) => {
      submit.mutate(
        { assignmentId, answers, startedAt: new Date().toISOString() },
        {
          onSuccess: (res) => {
            setResult(res)
            const status = res.passed ? 'success' : 'info'
            const emoji = res.passed ? '🎉' : '💪'
            toast[status](`${emoji} Đã nộp bài — ${res.percent}%`)
          },
          // Đã nộp xong mà báo lỗi mạng thì không chặn người dùng ở lại
          // trang: nút "Về danh sách" vẫn dùng được.
          onError: (error) =>
            toast.error(error.message || 'Nộp bài không thành công. Vui lòng thử lại.'),
        },
      )
    },
    [assignmentId, submit],
  )

  if (isLoading || quizLoading) {
    return (
      <div
        role="status"
        className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-[15px] text-slate-600"
      >
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
        Đang tải bài tập…
      </div>
    )
  }

  const backToList = onBack || (() => navigate('/client/sessions'))

  if (error) {
    return (
      <QuizStatusCard
        icon={AlertCircle}
        tone="bg-rose-50 text-rose-600"
        title="Không thể tải bài tập"
        message={error.message || 'Có lỗi khi kết nối. Vui lòng thử lại sau ít phút.'}
        onBack={backToList}
      />
    )
  }

  if (!assignment || !quiz || quiz.questions.length === 0) {
    return (
      <QuizStatusCard
        icon={SearchX}
        tone="bg-slate-100 text-slate-500"
        title="Không tìm thấy bài tập"
        message="Bài tập này không tồn tại hoặc đã bị xoá. Bạn có thể chọn bài khác trong danh sách."
        onBack={backToList}
      />
    )
  }

  const deadlineClosed =
    assignment.allowLateSubmission === false &&
    assignment.dueDate &&
    openedAt > new Date(assignment.dueDate).getTime()
  if (deadlineClosed && assignment.status !== 'completed') {
    return (
      <QuizStatusCard
        icon={AlertCircle}
        tone="bg-rose-50 text-rose-600"
        title="Đã hết hạn nộp bài"
        message="Tham vấn viên không cho phép nộp trễ bài tập này."
        onBack={backToList}
      />
    )
  }

  return (
    <div className="space-y-4">
      {onBack ? (
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft size={16} /> Về bài tập của buổi
        </Button>
      ) : (
        <Link
          to="/client/sessions?tab=mine"
          className="inline-flex items-center gap-1 px-1 text-sm font-medium text-brand-700 transition-opacity duration-100 active:opacity-60"
        >
          <ArrowLeft className="h-4 w-4" /> Về danh sách bài tập
        </Link>
      )}

      <QuizPlayer quiz={quiz} onComplete={handleComplete} result={result} />
    </div>
  )
}
