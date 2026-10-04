/**
 * @file ClientQuizAttemptPage — Client làm 1 quiz cụ thể từ assignment.
 *
 * Resolve assignmentId → assignment → quiz → render <QuizPlayer />.
 *
 * BUG P0 đã sửa: trước đây kết quả chỉ ghi vào `cbt-quiz-results` (một key
 * riêng) mà KHÔNG cập nhật lại assignment, nên bệnh nhân làm xong thì danh
 * sách vẫn hiện "chưa làm" và therapist vẫn thấy bài đang chờ chấm. Nay ghi
 * cả 2 nơi qua `useCompleteAssignment`.
 */
import { useCallback } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { ArrowLeft, Loader2 } from 'lucide-react'

import { Card, CardContent, Button } from '@/components/ui'
import { QuizPlayer } from '@/features/quiz/ui/QuizPlayer'
import { useCompleteAssignment, useQuizzes } from '@/features/quiz/data/useQuizzes'
import { toast } from '@/app/providers/toastStore'

const STORAGE_KEY = 'cbt-quiz-results'

function loadResults() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveResult(assignmentId, result) {
  const all = loadResults()
  const next = {
    ...all,
    [assignmentId]: {
      ...result,
      completedAt: new Date().toISOString(),
    },
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  } catch (e) {
    console.warn('[Quiz] localStorage save failed:', e)
  }
}

export function ClientQuizAttemptPage() {
  const { assignmentId } = useParams()
  const navigate = useNavigate()
  const { data, isLoading, error } = useQuizzes()
  const complete = useCompleteAssignment()

  const handleComplete = useCallback(
    (result) => {
      // 1) Ghi lịch sử chi tiết (giữ nguyên hành vi cũ).
      saveResult(assignmentId, result)
      // 2) Cập nhật trạng thái + điểm vào assignment để therapist thấy.
      complete.mutate({ id: assignmentId, score: result.percent })

      const status = result.passed ? 'success' : 'info'
      const emoji = result.passed ? '🎉' : '💪'
      toast[status](`${emoji} Đã nộp bài — ${result.percent}%`)
    },
    [assignmentId, complete],
  )

  if (isLoading) {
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

  const assignment = data?.assignments?.find((a) => a.id === assignmentId)
  const quiz = data?.quizzes?.find((q) => q.id === assignment?.quizId)

  if (!assignment || !quiz) {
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
        className="inline-flex items-center gap-1 text-sm text-[var(--color-muted)] transition-colors hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" /> Về danh sách bài tập
      </Link>

      <QuizPlayer quiz={quiz} onComplete={handleComplete} />
    </div>
  )
}