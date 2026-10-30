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
import { ArrowLeft, Loader2 } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'

import { toast } from '@/app/providers/toastStore'
import { Card, CardContent, Button } from '@/components/ui'
import { useAssignmentDetail, useQuizDetail, useSubmitQuiz } from '@/features/quiz/data/useQuizzes'
import { QuizPlayer } from '@/features/quiz/ui/QuizPlayer'

export function ClientQuizAttemptPage() {
  const { assignmentId } = useParams()
  const navigate = useNavigate()

  const { data: assignmentData, isLoading, error } = useAssignmentDetail(assignmentId)
  const assignment = assignmentData?.assignment || null

  const { data: quizData, isLoading: quizLoading } = useQuizDetail(assignment?.quizId)
  const submit = useSubmitQuiz()

  // Kết quả BE trả về — `QuizPlayer` chỉ chuyển sang màn hình điểm khi có
  // giá trị này. Giữ trong state thay vì đọc từ mutation vì `mutate` chạy 1 lần,
  // còn component có thể render lại nhiều lần.
  const [result, setResult] = useState(null)

  const quiz = useMemo(() => {
    if (!quizData?.quiz) return null
    return { ...quizData.quiz, questions: quizData.questions || [] }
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
          onError: () => toast.error('Nộp bài không thành công. Vui lòng thử lại.'),
        },
      )
    },
    [assignmentId, submit],
  )

  if (isLoading || quizLoading) {
    return (
      <div className="flex items-center justify-center py-12 text-[var(--color-muted)]">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Đang tải bài tập...
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center">
          <h3 className="text-lg font-bold text-red-600">Không thể tải bài tập</h3>
          <p className="text-sm text-[var(--color-muted)]">{error.message}</p>
          <Button variant="outline" onClick={() => navigate('/client/quizzes')}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Về danh sách
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (!assignment || !quiz || quiz.questions.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-3 p-8 text-center">
          <h3 className="text-lg font-bold">Không tìm thấy bài tập</h3>
          <p className="text-sm text-[var(--color-muted)]">
            Bài tập <code>{assignmentId}</code> không tồn tại hoặc đã bị xoá.
          </p>
          <Button variant="outline" onClick={() => navigate('/client/quizzes')}>
            <ArrowLeft className="mr-1 h-4 w-4" /> Về danh sách
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <Link
        to="/client/quizzes"
        className="inline-flex items-center gap-1 px-1 text-sm font-medium text-brand-700 transition-opacity duration-100 active:opacity-60"
      >
        <ArrowLeft className="h-4 w-4" /> Về danh sách bài tập
      </Link>

      <QuizPlayer quiz={quiz} onComplete={handleComplete} result={result} />
    </div>
  )
}
