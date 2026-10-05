import { useCallback } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { getCurrentUser } from '@/data/mockAuth'
import { useAssignQuiz, useSaveQuizDraft } from '@/features/quiz/data/useQuizzes'

/**
 * @file useQuizAssignment — logic giao bài tập dùng chung cho các trang therapist.
 *
 * Tách ra vì cả `/therapist/courses`, `/therapist/courses/:id` và lịch đều cần
 * gọi `QuizAssignmentDialog`, và trước đây cả hai trang đều sai: một trang không
 * truyền `onSubmit` (bài tập rơi mất), trang kia chỉ `console.log` (không lưu gì).
 *
 * `assignment.deliveries` là mảng nhóm theo (chương trình, buổi) — bệnh nhân ở
 * khoá khác nhau thì giao tách biệt, nhưng quiz chỉ lưu 1 bản dùng chung.
 * Khi `deliveries` vắng mặt thì coi như 1 nhóm duy nhất từ `clients`.
 *
 * @returns {{ handleQuizSubmit: function }}
 */
export function useQuizAssignment() {
  const saveDraft = useSaveQuizDraft()
  const assign = useAssignQuiz()
  const push = useToastStore((s) => s.push)

  /**
   * @param {object} quiz - quiz từ QuizBuilder
   * @param {object|null} assignment - null = lưu nháp; có `deliveries` hoặc
   *   `clients` = giao bài
   */
  const handleQuizSubmit = useCallback(
    (quiz, assignment) => {
      // Lưu nháp: không giao cho ai.
      if (!assignment) {
        saveDraft.mutate({ quiz })
        push('success', `Đã lưu nháp "${quiz.title || 'bài tập'}".`)
        return
      }

      const deliveries =
        assignment.deliveries && assignment.deliveries.length > 0
          ? assignment.deliveries
          : [
              {
                clients: assignment.clients || [],
                courseId: assignment.courseId,
                sessionNumber: assignment.sessionNumber,
              },
            ]

      const totalClients = deliveries.reduce((n, d) => n + (d.clients?.length || 0), 0)
      if (totalClients === 0) {
        push('error', 'Chưa chọn bệnh nhân nào để giao bài.')
        return
      }

      const user = getCurrentUser()
      // Quiz chung cho mọi nhóm → lưu 1 lần rồi giao từng nhóm. Đồng thời lưu
      // `courseId` của nhóm đầu tiên để danh sách "Bài tập đã giao" còn tra
      // được ngược về giáo trình.
      const first = deliveries[0]
      const saved = saveDraft.mutate(
        {
          quiz,
          meta: {
            courseId: first.courseId,
            courseTitle: first.courseTitle,
            sessionNumber: first.sessionNumber,
          },
        },
        { throwOnError: false },
      )
      const quizRef = { ...(saved?.data || quiz) }
      if (!quizRef.id) {
        quizRef.id = `quiz-new-${Date.now()}`
      }

      // Gộp toàn bộ nhóm thành 1 payload để mutation chạy đúng 1 lần — mỗi
      // bệnh nhân vẫn nhận 1 assignment riê vì `useMyAssignments` lọc theo
      // `clientId`.
      const byCourse = new Map()
      for (const d of deliveries) {
        const key = `${d.courseId || ''}|${d.sessionNumber || ''}`
        if (!byCourse.has(key)) {
          byCourse.set(key, {
            courseId: d.courseId,
            courseTitle: d.courseTitle,
            sessionNumber: d.sessionNumber,
            clients: [],
          })
        }
        byCourse.get(key).clients.push(...(d.clients || []))
      }

      // `useAssignQuiz` nhận 1 nhóm; nhóm đầu tiên đi trước, các nhóm còn lại
      // giao tiếp ngay sau khi nhóm đầu thành công.
      const groups = [...byCourse.values()]
      const [firstGroup, ...restGroups] = groups

      assign.mutate(
        {
          quiz: quizRef,
          clients: firstGroup.clients,
          options: {
            dueDate: assignment.dueDate,
            therapistId: user?.id || '',
            courseId: firstGroup.courseId,
            courseTitle: firstGroup.courseTitle,
            sessionNumber: firstGroup.sessionNumber,
          },
        },
        {
          onSuccess: () => {
            for (const g of restGroups) {
              assign.mutate({
                quiz: quizRef,
                clients: g.clients,
                options: {
                  dueDate: assignment.dueDate,
                  therapistId: user?.id || '',
                  courseId: g.courseId,
                  courseTitle: g.courseTitle,
                  sessionNumber: g.sessionNumber,
                },
              })
            }
            const names = groups.flatMap((g) => g.clients.map((c) => c.fullName)).filter(Boolean)
            push(
              'success',
              `Đã giao bài tập cho ${totalClients} bệnh nhân: ${names.join(', ')}.`,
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
