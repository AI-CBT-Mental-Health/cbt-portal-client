import { Navigate, useParams } from 'react-router-dom'

import { useAssignmentDetail } from '@/features/quiz/data/useQuizzes'

export function LegacyExerciseRedirect() {
  const { assignmentId } = useParams()
  const { data, isLoading } = useAssignmentDetail(assignmentId)
  if (assignmentId && isLoading)
    return (
      <p role="status" className="p-6">
        Đang mở bài tập trong chương trình điều trị…
      </p>
    )
  const assignment = data?.assignment
  const target = assignment?.courseId
    ? `/client/sessions/courses/${encodeURIComponent(assignment.courseId)}?tab=mine&sessionNumber=${assignment.sessionId || 1}&assignmentId=${encodeURIComponent(assignment.id)}`
    : '/client/sessions?tab=mine'
  return <Navigate to={target} replace />
}
