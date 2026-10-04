import { useCallback } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { getCurrentUser } from '@/data/mockAuth'
import { useAssignQuiz, useSaveQuizDraft } from '@/features/quiz/data/useQuizzes'

/**
 * @file useQuizAssignment — logic giao bài tập dùng chung cho các trang therapist.
 *
 * Tách ra vì cả `/therapist/courses` và `/therapist/courses/:id` đều cần gọi
 * `QuizAssignmentDialog`, và trước đây cả hai đều sai: một trang không truyền
 * `onSubmit` (bài tập rơi mất), trang kia chỉ `console.log` (không lưu gì).
 *
 * @returns {{ handleQuizSubmit: function }}
 */
export function useQuizAssignment() {
  const saveDraft = useSaveQuizDraft()
  const assign = useAssignQuiz()
  const push = useToastStore((s) => s.push)

  /**
   * @param {object} quiz - quiz từ QuizBuilder
   * @param {object|null} assignment - null = lưu nháp, có clients = giao bài
   */
  const handleQuizSubmit = useCallback(
    (quiz, assignment) => {
      // Lưu nháp: không giao cho ai.
      if (!assignment) {
        saveDraft.mutate({ quiz })
        push('success', `Đã lưu nháp "${quiz.title || 'bài tập'}".`)
        return
      }

      const clients = assignment.clients || []
      if (clients.length === 0) {
        push('error', 'Chưa chọn bệnh nhân nào để giao bài.')
        return
      }

      const user = getCurrentUser()
      // Lưu quiz trước để assignment có quizId hợp lệ rồi mới giao.
      const saved = saveDraft.mutate(
        { quiz, meta: { courseId: assignment.courseId, sessionNumber: assignment.sessionNumber } },
        { throwOnError: false },
      )
      const quizRef = saved?.data || quiz
      if (!quizRef.id) {
        quizRef.id = `quiz-new-${Date.now()}`
      }

      assign.mutate(
        {
          quiz: quizRef,
          clients,
          options: {
            dueDate: assignment.dueDate,
            therapistId: user?.id || '',
            courseId: assignment.courseId,
            sessionNumber: assignment.sessionNumber,
          },
        },
        {
          onSuccess: (created) => {
            push(
              'success',
              `Đã giao bài tập cho ${created.length} bệnh nhân: ${created
                .map((a) => a.clientName)
                .join(', ')}.`,
            )
          },
          onError: () => push('error', 'Không giao được bài tập. Vui lòng thử lại.'),
        },
      )
    },
    [assign, push, saveDraft],
  )

  return { handleQuizSubmit }
}
