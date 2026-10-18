/**
 * @file questionBank — pure domain cho ngân hàng câu hỏi dùng chung.
 *
 * MÔ HÌNH SỞ HỮU (quyết định nghiệp vụ):
 *
 *   - Kho CHUNG (`scope: 'global'`): do admin soạn, mọi tham vấn viên đều thấy,
 *     ai cũng dùng được nhưng không ai sửa được.
 *   - Kho CÁ NHÂN (`scope: 'personal'`): mỗi tham vấn viên tự thêm câu hỏi riêng
 *     cho caseload của mình (ví dụ câu hỏi về ca lâm sàng cụ thể), chỉ chính họ
 *     thấy và sửa.
 *
 * Vì sao tách 2 loại: câu hỏi về "All-or-Nothing Thinking" là kiến thức CBT
 * chuẩn, ai cũng dùng được → thuộc kho chung. Còn "Anh chị đánh giá thế nào về
 * mất ngủ sau khi con khó học?" thuộc về ca lâm sàng cụ thể → kho cá nhân.
 * Trộn 2 loại vào một chỗ sẽ khiến admin phải duyệt câu hỏi riêng của từng bác sĩ.
 *
 * Pure module: không React, không axios, không localStorage. Phần lưu trữ ở
 * `features/questionBank/data/useQuestionBank.js`.
 */

import { inferTopic } from '@/features/quiz/domain/quizBankFilter'

/** Kho câu hỏi dùng chung do admin quản lý. */
export const SCOPE_GLOBAL = 'global'
/** Kho câu hỏi riêng của từng tham vấn viên. */
export const SCOPE_PERSONAL = 'personal'

/** Trạng thái duyệt của câu hỏi trong kho chung. */
export const STATUS_DRAFT = 'draft'
export const STATUS_PUBLISHED = 'published'
export const STATUS_ARCHIVED = 'archived'

/**
 * Dạng câu hỏi admin có thể tạo từ giao diện quản lý kho.
 *
 * Chỉ liệt kê 3 dạng đơn giản vì ngân hàng dùng để tái sử dụng nhanh; các dạng
 * phức tạp (matching, hotspot, memory…) đã có sẵn editor riêng trong
 * `QuizBuilder` — admin không cần tạo lại ở đây.
 */
export const BANK_EDITABLE_TYPES = [
  { value: 'mcq', label: 'Chọn 1 đáp án' },
  { value: 'multi', label: 'Chọn nhiều đáp án' },
  { value: 'truefalse', label: 'Đúng / Sai' },
  { value: 'fillblank', label: 'Điền vào chỗ trống' },
]

/**
 * Hậu tố ngẫu nhiên cho id — tránh trùng khi 2 câu được thêm trong cùng 1 ms
 * (React bọc cập nhật state liên tiếp có thể rơi vào cùng tick).
 *
 * @returns {string}
 */
function randomSuffix() {
  return Math.random().toString(36).slice(2, 6)
}

/**
 * Sinh id câu hỏi mới, không trùng với câu đang có.
 *
 * @param {string[]} existingIds
 * @param {string} scope - 'global' | 'personal'
 * @returns {string}
 */
export function newQuestionId(existingIds, scope = SCOPE_PERSONAL) {
  const prefix = scope === SCOPE_GLOBAL ? 'admin-q' : 'my-q'
  const taken = new Set(existingIds || [])
  let n = 1
  let id = `${prefix}-${String(n).padStart(3, '0')}`
  while (taken.has(id)) {
    n += 1
    id = `${prefix}-${String(n).padStart(3, '0')}`
  }
  return id
}

/**
 * Tạo câu hỏi rỗng đúng dạng, sẵn sàng cho form nhập.
 *
 * @param {object} params
 * @param {string[]} [params.existingIds]
 * @param {string} [params.scope]
 * @param {string} [params.createdBy]
 * @returns {object}
 */
export function createEmptyQuestion({
  existingIds = [],
  scope = SCOPE_PERSONAL,
  createdBy = '',
} = {}) {
  const id = newQuestionId(existingIds, scope)
  const now = new Date().toISOString()
  const base = {
    id,
    scope,
    status: scope === SCOPE_GLOBAL ? STATUS_DRAFT : STATUS_PUBLISHED,
    points: 1,
    explanation: '',
    topic: 'other',
    createdBy,
    createdAt: now,
    updatedAt: now,
  }
  switch (scope === SCOPE_GLOBAL ? BANK_EDITABLE_TYPES[0].value : 'mcq') {
    case 'truefalse':
      return { ...base, type: 'truefalse', prompt: '', correct: true }
    case 'fillblank':
      return {
        ...base,
        type: 'fillblank',
        prompt: '',
        text: '',
        blanks: [{ id: `${id}-b1`, correctAnswers: [''], caseSensitive: false }],
      }
    case 'multi':
      return {
        ...base,
        type: 'multi',
        prompt: '',
        options: [
          { id: `${id}-o1`, text: '' },
          { id: `${id}-o2`, text: '' },
        ],
        correctOptionIds: [`${id}-o1`],
      }
    default:
      return {
        ...base,
        type: 'mcq',
        prompt: '',
        options: [
          { id: `${id}-o1`, text: '' },
          { id: `${id}-o2`, text: '' },
        ],
        correctOptionId: `${id}-o1`,
      }
  }
}

/**
 * Kiểm tra câu hỏi trước khi lưu vào kho.
 *
 * VÌ SAO CẦN: câu hỏi thiếu đáp án đúng sẽ chạy được trong UI soạn bài nhưng
 * bệnh nhân nhận bài sẽ không bao giờ làm đúng — lỗi âm thầm, phát hiện muộn.
 * Chặn ngay lúc lưu kho thì admin sửa được ngay.
 *
 * @param {object} q
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validateQuestion(q) {
  const errors = []
  if (!q?.type) errors.push('Chưa chọn dạng câu hỏi.')
  if (!q?.prompt?.trim()) errors.push('Nội dung câu hỏi là bắt buộc.')

  switch (q?.type) {
    case 'mcq': {
      const opts = q.options || []
      if (opts.length < 2) errors.push('Cần ít nhất 2 đáp án.')
      if (opts.some((o) => !o.text?.trim())) errors.push('Có đáp án trống.')
      if (!opts.some((o) => o.id === q.correctOptionId)) {
        errors.push('Chưa chọn đáp án đúng.')
      }
      break
    }
    case 'multi': {
      const opts = q.options || []
      if (opts.length < 2) errors.push('Cần ít nhất 2 đáp án.')
      if (opts.some((o) => !o.text?.trim())) errors.push('Có đáp án trống.')
      if (!q.correctOptionIds?.length) errors.push('Chưa chọn đáp án đúng.')
      else if (q.correctOptionIds.some((id) => !opts.some((o) => o.id === id))) {
        errors.push('Đáp án đúng không còn khớp với danh sách đáp án.')
      }
      break
    }
    case 'truefalse':
      if (typeof q.correct !== 'boolean') errors.push('Chưa chọn đáp án đúng.')
      break
    case 'fillblank':
      if (!q.text?.trim()) errors.push('Chưa nhập đoạn có chỗ trống.')
      else if (!q.text.includes('___')) errors.push('Đoạn cần chỗ trống, viết bằng dấu ___.')
      if (!q.blanks?.some((b) => b.correctAnswers?.some((a) => a.trim()))) {
        errors.push('Chỗ trống cần ít nhất 1 đáp án đúng.')
      }
      break
    default:
      errors.push(`Dạng câu hỏi "${q?.type}" chưa hỗ trợ trong quản lý kho.`)
  }
  return { valid: errors.length === 0, errors }
}

/**
 * Chuẩn hoá câu trước khi lưu: bỏ khoảng trắng thừa, suy topic, chốt
 * `updatedAt`. Không mutate input.
 *
 * @param {object} q
 * @returns {object}
 */
export function normalizeQuestion(q) {
  if (!q) return q
  const prompt = (q.prompt || '').trim()
  return {
    ...q,
    prompt: q.type === 'fillblank' ? undefined : prompt,
    text: q.text?.trim() || undefined,
    explanation: (q.explanation || '').trim(),
    // `other` là giá trị mặc định khi chưa xếp nhóm, không phải lựa chọn có
    // chủ ý — nên vẫn phải suy lại từ nội dung. Nếu để nguyên, câu hỏi mới
    // tạo sẽ kẹt vĩnh viễn ở nhóm "Khác" dù nội dung rõ ràng thuộc nhóm khác.
    topic: q.topic && q.topic !== 'other' ? q.topic : inferTopic({ ...q, topic: undefined }),
    updatedAt: new Date().toISOString(),
  }
}

/**
 * Sao chép 1 câu từ kho chung sang kho cá nhân.
 *
 * VÌ SAO CẦN HÀNH ĐỘNG NÀY: câu của admin là tài sản chung, tham vấn viên sửa
 * (đổi đáp án, viết lại) sẽ ảnh hưởng mọi người. Nên muốn tu biến thì phải tạo
 * bản sao thuộc sở hữu riêng.
 *
 * @param {object} source - câu gốc trong kho chung
 * @param {object} params
 * @param {string[]} params.existingIds - id câu đang có trong kho cá nhân
 * @param {string} params.clonedBy - id tham vấn viên
 * @returns {object} câu mới, `scope` chuyển thành personal
 */
export function cloneToPersonalBank(source, { existingIds, clonedBy }) {
  const id = newQuestionId(existingIds, SCOPE_PERSONAL)
  const now = new Date().toISOString()
  // Id của option/blanks cũng phải đổi, nếu không 2 câu sẽ dùng chung id đáp
  // án → chấm điểm tính nhầm sang câu kia.
  //
  // Giữ nguyên phần hậu tố của id cũ: `admin-q-001-o2` → `my-q-030-o2` (không
  // phải `my-q-030-2`, mất chữ `o` sẽ lệch với id mà ta tạo ở trên).
  const remap = (oldId) => `${id}-${String(oldId).slice(String(source.id).length + 1)}`
  return {
    ...source,
    id,
    scope: SCOPE_PERSONAL,
    status: STATUS_PUBLISHED,
    options: source.options?.map((o) => ({ ...o, id: remap(o.id) })),
    correctOptionId: source.correctOptionId ? remap(source.correctOptionId) : undefined,
    correctOptionIds: source.correctOptionIds?.map(remap),
    blanks: source.blanks?.map((b, i) => ({
      ...b,
      id: `${id}-b${i + 1}`,
    })),
    clonedFrom: source.id,
    clonedBy,
    createdBy: clonedBy,
    createdAt: now,
    updatedAt: now,
  }
}

/**
 * Câu nào thuộc kho chung, câu nào thuộc về 1 tham vấn viên.
 *
 * @param {object[]} questions - tất cả câu đã gộp (chung + cá nhân)
 * @param {string} [counselorId]
 * @returns {{ global: object[], personal: object[] }}
 */
export function splitByScope(questions, counselorId) {
  const global = []
  const personal = []
  for (const q of questions || []) {
    if (q.scope === SCOPE_GLOBAL) global.push(q)
    else if (!counselorId || q.createdBy === counselorId) personal.push(q)
  }
  return { global, personal }
}

/**
 * Bản sao của 1 câu trong kho, dùng để nhúng vào 1 bài tập cụ thể.
 *
 * @typedef {object} CopyOptions
 * @property {number} index - vị trí câu trong bài (dùng sinh id)
 * @property {number} [now] - timestamp, mặc định `Date.now()`
 */

/**
 * Chuyển 1 câu trong kho thành câu của bài tập.
 *
 * VÌ SAO PHẢI SINH ID MỚI (không dùng lại id kho): bài tập là bản sao độc lập
 * với kho — cùng 1 câu có thể nằm trong nhiều bài khác nhau và cùng 1 câu có
 * thể được kéo vào cùng 1 bài nhiều lần. Nếu giữ nguyên id kho, bài sẽ có 2
 * câu trùng id: `quizGrader` gom đáp án theo id nên chấm nhầm câu, và các editor
 * sinh `useId` từ id sẽ đụng nhau.
 *
 * Id của option/blanks cũng phải remap theo, nếu không `correctOptionId` sẽ
 * trỏ tới id không tồn tại trong bài → không câu nào chấm được điểm.
 *
 * Metadata kho (`scope`, `createdBy`, `clonedFrom`, `status`) bị bỏ vì không có
 * ý nghĩa ở cấp bài tập — lưu vào bài chỉ làm dữ liệu giao bẩm.
 *
 * @param {object} bankQuestion
 * @param {CopyOptions} options
 * @returns {object}
 */
export function copyQuestionFromBank(bankQuestion, { index, now = Date.now() }) {
  const newId = `q-${now}-${index}-${randomSuffix()}`
  const sourceId = String(bankQuestion.id)
  const remap = (oldId) => `${newId}-${String(oldId).slice(sourceId.length + 1)}`
  return {
    ...bankQuestion,
    id: newId,
    scope: undefined,
    createdBy: undefined,
    clonedFrom: undefined,
    clonedBy: undefined,
    status: undefined,
    options: bankQuestion.options?.map((o) => ({ ...o, id: remap(o.id) })),
    correctOptionId: bankQuestion.correctOptionId ? remap(bankQuestion.correctOptionId) : undefined,
    correctOptionIds: bankQuestion.correctOptionIds?.map(remap),
    blanks: bankQuestion.blanks?.map((b, i) => ({ ...b, id: `${newId}-b${i + 1}` })),
  }
}

/**
 * Câu nào 1 tham vấn viên được quyền sửa/xoá.
 *
 * Nguyên tắc: chỉ chủ sở hữu được sửa câu của mình. Admin cũng không sửa được
 * câu cá nhân của tham vấn viên — nếu không thì ranh giới "ai chịu trách nhiệm
 * về nội dung lâm sàng" bị xoá.
 *
 * @param {object} q
 * @param {object} user
 * @returns {boolean}
 */
export function canEditQuestion(q, user) {
  if (!q || !user) return false
  if (q.scope === SCOPE_GLOBAL) return user.role === 'admin'
  return q.createdBy === user.id
}

/** @param {object} q @param {object} user @returns {boolean} */
export function canDeleteQuestion(q, user) {
  return canEditQuestion(q, user)
}

/**
 * Thống kê kho để hiển thị trên dashboard.
 *
 * @param {object[]} questions
 * @returns {{
 *   total: number, globalCount: number, personalCount: number,
 *   byType: {type: string, count: number}[], byTopic: {topic: string, count: number}[],
 * }}
 */
/**
 * Đếm câu hỏi theo scope / type / topic để hiện thị stat + filter dropdown.
 *
 * Hàm này cố ý KHÔNG tự filter `status === 'archived'`. Archived là
 * soft-delete: câu đã xoá mềm không hiện trong list nhưng vẫn còn trong các
 * bài tập đã giao. Nếu tự filter ở đây, `bankStats` sẽ trả 2 bộ số khác
 * nhau tùy caller — khó debug. Caller (thường là `useQuestionBank`) phải
 * loại archived trước khi gọi. Test `bankStats` dòng "counts archived
 * questions" cố ý assert hành vi này.
 *
 * @param {object[]} questions
 * @returns {{
 *   total: number, globalCount: number, personalCount: number,
 *   byType: {type: string, count: number}[], byTopic: {topic: string, count: number}[],
 * }}
 */
export function bankStats(questions) {
  const list = questions || []
  const typeMap = new Map()
  const topicMap = new Map()
  for (const q of list) {
    typeMap.set(q.type, (typeMap.get(q.type) || 0) + 1)
    const t = q.topic || inferTopic(q)
    topicMap.set(t, (topicMap.get(t) || 0) + 1)
  }
  return {
    total: list.length,
    globalCount: list.filter((q) => q.scope === SCOPE_GLOBAL).length,
    personalCount: list.filter((q) => q.scope !== SCOPE_GLOBAL).length,
    byType: [...typeMap.entries()].map(([type, count]) => ({ type, count })).sort((a, b) => b.count - a.count),
    byTopic: [...topicMap.entries()].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count),
  }
}
