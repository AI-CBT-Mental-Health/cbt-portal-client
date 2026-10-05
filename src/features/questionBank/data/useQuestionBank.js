import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch } from '@/core/http/httpClient'
import { getCurrentUser } from '@/data/mockAuth'
import {
  archiveQuestion,
  mergeWithSeed,
  upsertManyQuestions,
  upsertQuestion,
} from '@/data/mockQuestionBank'
import {
  SCOPE_GLOBAL,
  STATUS_ARCHIVED,
  STATUS_DRAFT,
  STATUS_PUBLISHED,
  canDeleteQuestion,
  canEditQuestion,
  cloneToPersonalBank,
  splitByScope,
} from '@/features/questionBank/domain/questionBank'

/**
 * @file useQuestionBank — hooks đọc/ghi ngân hàng câu hỏi.
 *
 * Mô hình quyền (xem `domain/questionBank.js`):
 *   - `scope: 'global'`  → admin soạn, mọi tham vấn viên đọc, không ai sửa.
 *   - `scope: 'personal'` → mỗi tham vấn viên tự thêm, chỉ chính họ thấy/sửa.
 */

const RESOURCE = 'question-bank'

/**
 * Toàn bộ câu hỏi đang hoạt động (chung + cá nhân của user hiện tại).
 *
 * Câu `archived` bị loại khỏi kết quả: câu đã xoá mềm không nên hiện trong
 * danh sách để chọn nữa, nhưng vẫn còn trong các bài tập đã soạn.
 *
 * @returns {import('@tanstack/react-query').UseQueryResult<{questions: object[]}>}
 */
export function useQuestionBank() {
  return useQuery({
    queryKey: [RESOURCE],
    queryFn: async () => {
      const seed = await apiFetch(RESOURCE)
      const { questions } = mergeWithSeed(seed)
      return { questions: questions.filter((q) => q.status !== 'archived') }
    },
    staleTime: 60 * 1000,
  })
}

/**
 * Kho chung của admin + kho riêng của tham vấn viên, tách sẵn cho 2 tab.
 *
 * VỀ VIỆC LỌC BẢN NHÁP: câu `draft` của kho chung chỉ hiện với chính admin.
 * Nếu để lọc ở đây thay vì ở `useQuestionBank` là vì `useQuestionBank` không biết
 * vai trò, còn hook này thì có. Câu nháp là bản đang soạn dở — để tham vấn
 * viên thấy câu chưa duyệt nghĩa là họ giao cho bệnh nhân nội dung chưa được
 * ai chịu trách nhiệm.
 *
 * @returns {{
 *   global: object[], personal: object[], all: object[],
 *   isLoading: boolean, isError: boolean,
 * }}
 */
export function useQuestionBankByScope() {
  const { data, isLoading, isError } = useQuestionBank()
  const user = getCurrentUser()
  const isAdmin = user?.role === 'admin'
  const all = data?.questions || []
  const { global, personal } = splitByScope(all, user?.id)
  return {
    global: isAdmin ? global : global.filter((q) => q.status !== STATUS_DRAFT),
    personal,
    all,
    isLoading,
    isError,
  }
}

/**
 * 1 câu hỏi theo id.
 *
 * @param {string} id
 * @returns {{ data: object|null, isLoading: boolean }}
 */
export function useBankQuestion(id) {
  const { data, isLoading } = useQuestionBank()
  return { data: data?.questions?.find((q) => q.id === id) || null, isLoading }
}

/**
 * Thêm/sửa 1 câu hỏi. Tự kiểm tra quyền sở hữu trước khi ghi.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useSaveQuestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (question) => {
      const user = getCurrentUser()
      if (question.scope === SCOPE_GLOBAL && user?.role !== 'admin') {
        throw new Error('Chỉ quản trị viên mới sửa được kho câu hỏi chung.')
      }
      if (question.scope !== SCOPE_GLOBAL && question.createdBy && question.createdBy !== user?.id) {
        throw new Error('Chỉ sửa được câu hỏi trong kho của chính mình.')
      }
      return upsertQuestion({ ...question, createdBy: question.createdBy || user?.id })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Sao chép câu từ kho chung sang kho cá nhân.
 *
 * Gọi `cloneToPersonalBank` cho từng câu nguồn (domain xử lý việc đổi id đáp án
 * và ghi `clonedFrom`), rồi lưu cả lô. Câu đã có bản clone trong kho cá nhân
 * thì bỏ qua — tránh bấm 2 lần sinh 2 bản trùng nội dung.
 *
 * @param {{ sources: object[] }} params
 * @returns {import('@tanstack/react-query').UseMutationResult<{created: number}>}
 */
export function useCloneQuestionsToPersonal() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ sources }) => {
      const user = getCurrentUser()
      const { questions } = mergeWithSeed(await apiFetch(RESOURCE))
      const { personal } = splitByScope(questions, user?.id)
      const personalIds = new Set(personal.map((q) => q.id))
      const clonedSources = (sources || []).filter((s) => s.scope === SCOPE_GLOBAL)

      // Câu đã clone rồi: nhận diện bằng `clonedFrom` trỏ về câu gốc.
      const alreadyCloned = new Set(personal.map((q) => q.clonedFrom).filter(Boolean))
      const todo = clonedSources.filter((s) => !alreadyCloned.has(s.id))

      if (todo.length === 0) {
        return { created: 0 }
      }
      const clones = todo.map((s) => cloneToPersonalBank(s, { existingIds: [...personalIds], clonedBy: user?.id }))
      upsertManyQuestions(clones)
      return { created: clones.length }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Xoá (mềm) 1 câu hỏi — chỉ chủ sở hữu được xoá.
 *
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useDeleteQuestion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ question }) => {
      const user = getCurrentUser()
      if (!canDeleteQuestion(question, user)) {
        throw new Error('Không có quyền xoá câu hỏi này.')
      }
      return archiveQuestion(question.id)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

/**
 * Chuyển câu hỏi giữa các trạng thái duyệt (bản nháp ↔ đã xuất bản).
 *
 * VÌ SAO CẦN: câu mới trong kho chung mặc định là bản nháp — chỉ admin thấy,
 * bác sĩ không dùng được cho tới khi admin bấm "Xuất bản". Không có hàm đổi
 * trạng thái thì câu đó kẹt nháp vĩnh viễn.
 *
 * Quyền: chỉ admin với câu kho chung, hoặc chủ sở hữu với câu kho cá nhân.
 * Chặn ở tầng data chứ không chỉ ẩn nút ở UI, vì UI có thể bị gọi bỏ qua.
 *
 * @param {{ question: object, status: string }} params
 * @returns {import('@tanstack/react-query').UseMutationResult}
 */
export function useSetQuestionStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ question, status }) => {
      const user = getCurrentUser()
      if (!canEditQuestion(question, user)) {
        throw new Error('Không có quyền đổi trạng thái câu hỏi này.')
      }
      if (![STATUS_DRAFT, STATUS_PUBLISHED, STATUS_ARCHIVED].includes(status)) {
        throw new Error(`Trạng thái "${status}" không hợp lệ.`)
      }
      return upsertQuestion({ ...question, status })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [RESOURCE] }),
  })
}

export { canEditQuestion, canDeleteQuestion }
