import { useCallback } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { useAssignQuiz, useCreateQuiz } from '@/features/quiz/data/useQuizzes'
import { toQuizApiBody } from '@/features/quiz/domain/quizSchema'

/**
 * @file useQuizAssignment — logic giao bài tập dùng chung cho các trang therapist.
 *
 * Tách ra vì cả `/therapist/courses`, `/therapist/courses/:id` và lịch đều cần
 * gọi `QuizAssignmentDialog`, và trước đây cả hai trang đều sai: một trang không
 * truyền `onSubmit` (bài tập rơi mất), trang kia chỉ `console.log` (không lưu gì).
 *
 * THỨ TỰ BẮT BUỘC: tạo quiz trước, gán sau. `POST /quizzes/assign` cần
 * `quizId` đã tồn tại trong DB — id do BE sinh, nên không thể gán theo id tự
 * đặt ở client như lúc còn lưu localStorage.
 *
 * `assignment.deliveries` là mảng nhóm theo (chương trình, buổi) — bệnh nhân ở
 * khoá khác nhau thì giao tách biệt, nhưng quiz chỉ lưu 1 bản dùng chung.
 * Khi `deliveries` vắng mặt thì coi như 1 nhóm duy nhất từ `clients`.
 *
 * @returns {{ handleQuizSubmit: function }}
 */
export function useQuizAssignment() {
  const createQuiz = useCreateQuiz()
  const assign = useAssignQuiz()
  const push = useToastStore((s) => s.push)

  /**
   * @param {object} quiz - quiz từ QuizBuilder
   * @param {object|null} assignment - null = lưu nháp; có `deliveries` hoặc
   *   `clients` = giao bài
   */
  const handleQuizSubmit = useCallback(
    async (quiz, assignment) => {
      // Gom nhóm (chương trình, buổi) trước — cần cả khi chỉ lưu nháp để báo lỗi
      // sớm nếu không có ai được chọn.
      const deliveries =
        assignment?.deliveries && assignment.deliveries.length > 0
          ? assignment.deliveries
          : [
              {
                clients: assignment?.clients || [],
                courseId: assignment?.courseId,
                sessionNumber: assignment?.sessionNumber,
              },
            ]

      const totalClients = deliveries.reduce((n, d) => n + (d.clients?.length || 0), 0)

      // Lưu nháp: tạo quiz nhưng không giao cho ai.
      if (!assignment) {
        try {
          await createQuiz.mutateAsync(toQuizApiBody(quiz))
          push('success', `Đã lưu nháp "${quiz.title || 'bài tập'}".`)
        } catch {
          push('error', 'Không lưu được bài nháp. Vui lòng thử lại.')
        }
        return
      }

      if (totalClients === 0) {
        push('error', 'Chưa chọn bệnh nhân nào để giao bài.')
        return
      }

      // 1) Tạo quiz 1 lần cho mọi nhóm — bài soạn là 1 tài sản, không nhân bản
      //    theo số nhóm giao.
      let quizId
      try {
        const created = await createQuiz.mutateAsync(toQuizApiBody(quiz))
        quizId = created?.id
      } catch {
        push('error', 'Không tạo được bài tập. Vui lòng thử lại.')
        return
      }
      if (!quizId) {
        push('error', 'Bài tập không có mã nên chưa giao được. Vui lòng thử lại.')
        return
      }

      // 2) Gán từng nhóm. Nhóm đầu đi trước; nhóm sau chỉ chạy khi nhóm trước
      //    thành công để không báo "đã giao cho N người" khi thực tế còn thiếu.
      const groups = deliveries.filter((d) => (d.clients?.length || 0) > 0)
      const names = []
      let delivered = 0

      for (const group of groups) {
        const clientIds = group.clients.map((c) => c.id).filter(Boolean)
        if (clientIds.length === 0) continue
        try {
          await assign.mutateAsync({
            quizId,
            clientIds,
            clientName: group.clients[0]?.displayName || null,
            courseId: group.courseId || null,
            sessionId: group.sessionNumber ?? null,
            dueDate: assignment.dueDate || null,
          })
          delivered += clientIds.length
          names.push(...group.clients.map((c) => c.displayName).filter(Boolean))
        } catch {
          // Dừng ngay: báo đúng số đã giao thay vì thành công giả.
          push(
            'error',
            `Đã giao được ${delivered}/${totalClients} bệnh nhân rồi thì lỗi. Vui lòng thử lại.`,
          )
          return
        }
      }

      push('success', `Đã giao bài tập cho ${delivered} bệnh nhân: ${names.join(', ')}.`)
    },
    [assign, createQuiz, push],
  )

  return { handleQuizSubmit }
}
