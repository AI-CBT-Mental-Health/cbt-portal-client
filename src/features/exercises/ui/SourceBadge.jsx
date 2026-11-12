/**
 * @file SourceBadge — phân biệt 2 loại bài được giao.
 *
 * "Bài được giao" đến từ 2 module khác nhau (bài tập `GET /exercises` và bài
 * kiểm tra `GET /quizzes/assignments`) nhưng cùng nằm ở chỗ "bài được giao".
 * Badge giúp bệnh nhân hiểu đây là 2 loại bài khác nhau, tránh tưởng là 1 loại.
 *
 * Tách thành file riêng vì dùng ở nhiều component (hero + danh sách) — quy
 * tắc `react-refresh/only-export-components` không cho export hàm từ file
 * component.
 */

const SOURCE_META = {
  exercise: { label: 'Bài tập', className: 'bg-brand-50 text-brand-700' },
  quiz: { label: 'Bài kiểm tra', className: 'bg-violet-50 text-violet-700' },
}

/**
 * @param {object} props
 * @param {'exercise'|'quiz'} props.source
 */
export function SourceBadge({ source }) {
  const meta = SOURCE_META[source]
  if (!meta) return null
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
