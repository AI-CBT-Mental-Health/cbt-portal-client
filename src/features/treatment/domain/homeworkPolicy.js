/**
 * @file homeworkPolicy — pure module, no React/axios.
 *
 * QUY TẮC LÂM SÀNG (2026-10): giáo trình (curriculum) KHÔNG chứa bài tập soạn sẵn.
 *
 * Lý do: mỗi buổi học có một bệnh nhân khác nhau, tình trạng lâm sàng khác nhau.
 * Bài tập phải bám theo tình trạng đó, nên:
 * - Giáo trình chỉ mô tả mục tiêu / agenda / tài liệu buổi học.
 * - Bài tập (quiz / handout) giao RIÊNG cho từng bệnh nhân ở từng buổi, sau khi
 *   bác sĩ đánh giá họ ở buổi đó (xem `/therapist/assignments` và lịch buổi hẹn).
 * - Nội dung giáo trình tải từ thư viện (Library) vẫn giữ nguyên dạng gốc; giáo
 *   trình chỉ mô tả *cấu trúc* buổi học, còn thư viện handouts là *pool* để bác sĩ
 *   chọn khi giao cho từng bệnh nhân.
 *
 * File này là nguồn sự thật duy nhất của quy tắc này. UI ở
 * `course-editor-modal.jsx`, `AssignDialog.jsx` và mock JSON chỉ reference tới
 * đây.
 */

/** Session shape chuẩn của giáo trình — KHÔNG có field `homework`. */
const SESSION_SHAPE = {
  number: 1,
  title: '',
  description: '',
  durationMin: 50,
  objectives: [],
  agenda: [],
}

/**
 * Bỏ field `homework` khỏi session curriculum (nếu có) — gọi khi clone từ thư viện
 * hoặc khi đọc curricula cũ trong localStorage.
 *
 * @param {object} session
 * @returns {object} session không còn `homework`
 */
export function stripSessionHomework(session) {
  if (!session) return session
  const { homework: _removed, ...rest } = session
  return rest
}

/**
 * Bỏ `homework` khỏi mọi session của 1 curriculum.
 * @param {object} curriculum
 * @returns {object} curriculum mới (immutable)
 */
export function stripCurriculumHomework(curriculum) {
  if (!curriculum) return curriculum
  const sessions = (curriculum.sessions || []).map(stripSessionHomework)
  return { ...curriculum, sessions }
}

/**
 * Chuẩn hoá session về shape chuẩn: bỏ `homework`, luôn có objectives/agenda.
 * @param {object} session
 * @param {number} index
 * @param {number} defaultDuration
 * @param {boolean} [stripHomework=true] - bỏ field `homework` (mặc định có)
 * @returns {object}
 */
export function normalizeCurriculumSession(session, index, defaultDuration, stripHomework = true) {
  const duration = Number(defaultDuration) || SESSION_SHAPE.durationMin
  const base = session || { number: index + 1, title: '', description: '', durationMin: duration }
  const cleaned = stripHomework ? stripSessionHomework(base) : false
  const source = cleaned || base
  const m = Number(base.durationMin) || duration
  return {
    ...SESSION_SHAPE,
    ...source,
    number: index + 1,
    durationMin: m,
    objectives: Array.isArray(base.objectives) ? base.objectives : [],
    agenda: Array.isArray(base.agenda) ? base.agenda : [],
  }
}

/**
 * Chuẩn hoá curriculum: sessions đánh lại số 1..N, bỏ homework, đảm bảo mảng.
 * @param {object} curriculum
 * @returns {object}
 */
export function normalizeCurriculum(curriculum, defaultDuration) {
  if (!curriculum) return curriculum
  const duration = defaultDuration || curriculum.sessionDurationMin || 50
  const count = curriculum.sessionCount || curriculum.sessions?.length || 0
  return {
    ...curriculum,
    sessionCount: count,
    sessions: Array.from({ length: count }, (_, i) =>
      normalizeCurriculumSession(curriculum.sessions?.[i], i, duration),
    ),
  }
}

/**
 * Merge patch từ modal sửa giáo trình vào curriculum gốc. Immutability: trả về object
 * mới, không mutate input.
 *
 * @param {object} curriculum - curriculum gốc
 * @param {object} patch - { title, summary, sessions, sessionCount, ... }
 * @returns {object} curriculum sau merge
 */
export function applyCoursePatch(curriculum, patch) {
  if (!curriculum) return curriculum
  return { ...curriculum, ...patch, updatedAt: new Date().toISOString() }
}
