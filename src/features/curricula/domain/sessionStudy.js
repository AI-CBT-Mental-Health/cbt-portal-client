/**
 * @file sessionStudy — logic thuần cho màn học/ôn tập (không React).
 *
 *  - `materialKind` / `materialExtension`: chọn cách xem trước tài liệu.
 *    Cloudinary lưu file `raw` không kèm đuôi (publicId bỏ extension), nên
 *    đuôi được suy từ MIME trước rồi mới tới tên file.
 *  - `REVIEW_GRADE_OPTIONS` / `describeReview`: nhãn tiếng Việt cho 4 mức FSRS
 *    và trạng thái ghi nhớ của một buổi.
 */

const MIME_EXTENSIONS = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'text/markdown': 'md',
}

const DOCUMENT_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'md',
])

/**
 * @param {{ mime?: string|null, name?: string }} material
 * @returns {string} đuôi file viết thường, '' nếu không xác định được
 */
export function materialExtension(material) {
  const mime = String(material?.mime || '').toLowerCase()
  if (MIME_EXTENSIONS[mime]) return MIME_EXTENSIONS[mime]
  const match = /\.([a-z0-9]{1,5})$/i.exec(String(material?.name || ''))
  return match ? match[1].toLowerCase() : ''
}

/**
 * @param {{ mime?: string|null, name?: string }} material
 * @returns {'image'|'video'|'document'|'other'}
 */
export function materialKind(material) {
  const mime = String(material?.mime || '').toLowerCase()
  if (mime.startsWith('image/')) return 'image'
  if (mime.startsWith('video/')) return 'video'
  return DOCUMENT_EXTENSIONS.has(materialExtension(material)) ? 'document' : 'other'
}

/** Thứ tự = mức nhớ tăng dần; `value` khớp `REVIEW_GRADES` ở BE. */
export const REVIEW_GRADE_OPTIONS = [
  { value: 'again', label: 'Quên rồi', hint: 'Cần học lại từ đầu' },
  { value: 'hard', label: 'Khó nhớ', hint: 'Nhớ lờ mờ' },
  { value: 'good', label: 'Nhớ', hint: 'Nhớ được ý chính' },
  { value: 'easy', label: 'Rất dễ', hint: 'Nhớ rõ, áp dụng được' },
]

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Trạng thái ghi nhớ của một buổi để hiển thị badge.
 *
 * @param {{ dueAt: string, retrievability: number, isDue: boolean } | undefined} review
 * @param {Date} [now]
 * @returns {{ tone: 'due'|'ok'|'new', label: string, percent: number|null }}
 */
export function describeReview(review, now = new Date()) {
  if (!review) return { tone: 'new', label: 'Chưa ôn', percent: null }
  const percent = Math.round(Math.min(1, Math.max(0, Number(review.retrievability) || 0)) * 100)
  if (review.isDue) return { tone: 'due', label: 'Đến lúc ôn lại', percent }
  const remainingMs = new Date(review.dueAt).getTime() - now.getTime()
  if (remainingMs < DAY_MS) return { tone: 'due', label: 'Ôn lại trong hôm nay', percent }
  return { tone: 'ok', label: `Ôn lại sau ${Math.ceil(remainingMs / DAY_MS)} ngày`, percent }
}
