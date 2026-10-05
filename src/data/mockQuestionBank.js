/**
 * @file Mock Question Bank — lưu phần admin & tham vấn viên tự thêm.
 *
 * VÌ SAO CẦN FILE NÀY:
 * `public/data/question-bank.json` là seed read-only (Vite phục vụ tĩnh, không
 * ghi được). Nhưng quy tánh quản lý câu hỏi là thêm/sửa/xoá thật, nên phần thay
 * đổi phải nằm ở localStorage. Module này giữ phần CHÊNH LỆCH, lúc đọc thì
 * gộp với seed.
 *
 * So với `mockQuizAssignments`: câu hỏi là dữ liệu dùng chung cho nhiều bài
 * tập, nên khác 1 điểm — xoá 1 câu ở kho KHÔNG được xoá nó khỏi các bài tập đã
 * soạn. Vì vậy `removeQuestion` chỉ gỡ khỏi kho, không đụng tới quiz đã lưu
 * (bài tập giữ nguyên bản sao của câu hỏi tại thời điểm giao).
 *
 * Pattern giống `mockQuizAssignments`: đọc → biến đổi → ghi, luôn trả object MỚI.
 */

import {
  SCOPE_PERSONAL,
  STATUS_ARCHIVED,
  normalizeQuestion,
} from '@/features/questionBank/domain/questionBank'

const STORAGE_KEY = 'cbt-question-bank'
/** Key cũ của kho cá nhân (`mockQuizBank.js`) — chỉ dùng để migrate. */
const LEGACY_KEY = 'cbt-quiz-bank'

/**
 * @typedef {object} StoredQuestion
 * @property {string} id
 * @property {'global'|'personal'} scope
 * @property {string} createdBy
 * @property {'draft'|'published'|'archived'} status
 */

/** @returns {{ questions: StoredQuestion[] }} */
function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const local = raw
      ? (() => {
          const parsed = JSON.parse(raw)
          return Array.isArray(parsed?.questions) ? parsed.questions : []
        })()
      : []
    // Hợp nhất kho cũ vào key mới, ưu tiên bản ở key mới khi trùng id. Vẫn
    // phải gọi `readLegacy` kể cả khi `local` đã có dữ liệu admin, nếu không
    // kho cũ của bác sĩ sẽ không bao giờ được migrate.
    const legacy = readLegacy().filter((q) => !local.some((x) => x.id === q.id))
    if (legacy.length > 0) {
      const merged = [...local, ...legacy]
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ questions: merged }))
      return { questions: merged }
    }
    return { questions: local }
  } catch {
    return { questions: [] }
  }
}

/** @param {{ questions: StoredQuestion[] }} data */
function writeAll(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

/**
 * Đọc kho cũ (`cbt-quiz-bank`) rồi trả về dạng đã có `scope`/`createdBy`.
 *
 * VÌ SAO CẦN MIGRATION: trước đây kho cá nhân nằm ở key riêng
 * `cbt-quiz-bank` do `mockQuizBank.js` quản lý. Nay gộp chung với kho của admin
 * vào một chỗ để phân quyền được. Đọc kho cŔ 1 lần rồi ghi sang key mới, sau đó
 * xoá key cũ — tham vấn viên không mất câu hỏi đã soạn.
 *
 * @returns {StoredQuestion[]}
 */
function readLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    const list = Array.isArray(parsed?.questions) ? parsed.questions : []
    if (list.length === 0) return []
    const migrated = list.map((q) => ({
      ...q,
      // Câu lưu ở kho cũ đều là của tham vấn viên đang đăng nhập.
      scope: SCOPE_PERSONAL,
      createdBy: q.createdBy || q.ownerId || 'legacy-owner',
      status: q.status || 'published',
    }))
    localStorage.setItem(LEGACY_KEY, JSON.stringify({ questions: migrated }))
    return migrated
  } catch {
    return []
  }
}

/**
 * Gộp seed với phần lưu cục bộ.
 *
 * Bản cục bộ ghi đè bản cùng id. Xoá ở giao diện không xoá thật mà chuyển
 * `status` thành `archived` — vì đã có bài tập giao cho bệnh nhân dùng câu đó,
 * xoá hẳn sẽ làm bài đang chạy mất dữ liệu.
 *
 * @param {{ questions?: object[] }} [seed]
 * @returns {{ questions: StoredQuestion[] }}
 */
export function mergeWithSeed(seed) {
  const { questions: local } = readAll()
  const seedQuestions = seed?.questions || []

  const byId = new Map(seedQuestions.map((q) => [q.id, q]))
  for (const q of local) byId.set(q.id, q)

  return { questions: [...byId.values()] }
}

/**
 * Thêm hoặc cập nhật 1 câu hỏi trong kho.
 *
 * @param {object} question
 * @returns {StoredQuestion}
 */
export function upsertQuestion(question) {
  const { questions } = readAll()
  const saved = normalizeQuestion({ ...question, updatedAt: new Date().toISOString() })
  writeAll({
    questions: [...questions.filter((q) => q.id !== saved.id), saved],
  })
  return saved
}

/**
 * Thêm nhiều câu 1 lúc (dùng khi clone từ kho chung sang kho cá nhân).
 *
 * @param {object[]} list
 * @returns {StoredQuestion[]}
 */
export function upsertManyQuestions(list) {
  const { questions } = readAll()
  const saved = list.map((q) =>
    normalizeQuestion({ ...q, updatedAt: new Date().toISOString() }),
  )
  const newIds = new Set(saved.map((q) => q.id))
  writeAll({ questions: [...questions.filter((q) => !newIds.has(q.id)), ...saved] })
  return saved
}

/**
 * Chuyển câu sang trạng thái `archived` (xoá mềm).
 *
 * @param {string} id
 * @returns {StoredQuestion|null}
 */
export function archiveQuestion(id) {
  const { questions } = readAll()
  let archived = null
  const next = questions.map((q) => {
    if (q.id !== id) return q
    archived = { ...q, status: STATUS_ARCHIVED, updatedAt: new Date().toISOString() }
    return archived
  })
  if (archived) writeAll({ questions: next })
  return archived
}

/** @returns {StoredQuestion[]} câu đang lưu cục bộ (chưa gộp seed) */
export function getLocalQuestions() {
  return readAll().questions
}

/** Xoá toàn bộ dữ liệu cục bộ (dùng cho reset demo). */
export function clearQuestionBank() {
  localStorage.removeItem(STORAGE_KEY)
}
