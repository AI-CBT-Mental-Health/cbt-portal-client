import { Calendar, ChevronRight, FileText } from 'lucide-react'
import { Link } from 'react-router-dom'

import { withoutBookPages } from '../domain/bookDisplay'

import { AssignmentTiming } from './AssignmentTiming'

import { Badge } from '@/components/ui'
import { formatDate } from '@/core/format'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

/**
 * @file Danh sách bài tập của buổi — dạng list cơ bản cho client.
 *
 * Trước đây tab "Bài tập trị liệu" mở sẵn **toàn bộ** worksheet của mọi bài
 * được giao, xếp dọc: buổi có 5 bài là 5 bảng lớn, người bệnh phải cuộn rất
 * dài mới biết mình còn bài nào. Giờ mỗi bài là một hàng gọn (tiêu đề, trạng
 * thái, hạn nộp, thời điểm giao) và **bấm vào hàng đó mở trang làm bài riêng**
 * (`ClientAssignmentWorkPage`) — cùng mô hình với phía tham vấn viên.
 *
 * Cả hàng là một `<Link>` duy nhất (không lồng nút trong nút) để chạm/vuốt
 * trên điện thoại và điều hướng bàn phím hoạt động như một list iOS.
 *
 * ## Vì sao list nằm trong `ScrollView`
 *
 * Bệnh nhân đi trị liệu nhiều tháng có thể có hàng trăm bài; list dài đẩy
 * trang xuống vô tận. `ScrollView` giữ khung cuộn cố định và chia trang bằng
 * scroll snap — cùng chuẩn với mọi list khác trong portal. Dữ liệu đã được
 * BE phân trang (`page`/`limit`), `pagination` là thanh chuyển trang.
 */

const STATUS = {
  graded: { label: 'Đã chấm', variant: 'success' },
  submitted: { label: 'Đã nộp', variant: 'warning' },
  in_progress: { label: 'Đang làm', variant: 'brand' },
  assigned: { label: 'Chờ làm', variant: 'outline' },
  revision_requested: { label: 'Cần nộp lại', variant: 'warning' },
}

const ACTION = {
  graded: 'Xem kết quả',
  submitted: 'Xem bài làm',
  in_progress: 'Làm tiếp',
  assigned: 'Làm bài',
  revision_requested: 'Nộp lại',
}

/** `description` của bài tập là HTML — list chỉ cần một dòng chữ thuần. */
function plainText(value) {
  if (!value) return ''
  return withoutBookPages(
    new DOMParser().parseFromString(String(value), 'text/html').body.textContent,
  ).trim()
}

function AssignmentRow({ exercise, href }) {
  const status = STATUS[exercise.status] ?? STATUS.assigned
  const graded = exercise.status === 'graded'
  const preview = plainText(exercise.description)
  return (
    <li>
      <Link
        to={href}
        className="group flex min-h-16 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 sm:px-5"
      >
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700"
        >
          <FileText size={17} />
        </span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <h4 className="min-w-0 text-[15px] font-semibold leading-snug text-slate-900">
              {withoutBookPages(exercise.title)}
            </h4>
            <Badge variant={status.variant}>
              {graded && exercise.gradeScore != null
                ? `${status.label} · ${exercise.gradeScore}/100`
                : status.label}
            </Badge>
          </div>
          {preview ? (
            <p className="line-clamp-2 break-words text-sm leading-relaxed text-slate-500">
              {preview}
            </p>
          ) : null}
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Calendar size={14} aria-hidden="true" />
            {exercise.dueDate
              ? `Hạn nộp: ${formatDate(exercise.dueDate)}`
              : 'Không giới hạn hạn nộp'}
          </p>
          <AssignmentTiming exercise={exercise} />
        </div>
        <span className="mt-1 flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700">
          <span className="hidden sm:inline">{ACTION[exercise.status] ?? ACTION.assigned}</span>
          <ChevronRight
            size={16}
            aria-hidden="true"
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </span>
      </Link>
    </li>
  )
}

export function ClientAssignmentList({
  assignments = [],
  workHref,
  title = 'Bài tập của bạn',
  ariaLabel = 'Bài tập của buổi',
  emptyLabel = 'Buổi này chưa có bài tập được giao.',
  /**
   * Tổng số bài trên **toàn bộ** danh sách (BE trả kèm trang hiện tại). Bỏ
   * trống thì đếm trên `assignments` — đúng khi list đã tải hết.
   */
  totalCount,
  /** Số bài đã nộp/đã chấm trên toàn bộ danh sách (BE trả `counts`). */
  doneCount,
  /** Thanh chuyển trang của BE (`ListPagination`), hiện ngay dưới khung cuộn. */
  pagination = null,
  scrollHeight = 'min(70vh, 640px)',
}) {
  const total = typeof totalCount === 'number' ? totalCount : assignments.length
  const done =
    typeof doneCount === 'number'
      ? doneCount
      : assignments.filter((item) => ['submitted', 'graded'].includes(item.status)).length
  return (
    <section aria-label={ariaLabel} className="min-w-0 space-y-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
        {total > 0 && (
          <p className="text-sm text-slate-500">
            {done}/{total} bài đã hoàn thành
          </p>
        )}
      </header>
      {total === 0 ? (
        <p className="cbt-surface px-5 py-8 text-center text-sm text-slate-500">{emptyLabel}</p>
      ) : (
        <div className="space-y-2">
          <ScrollView
            label={`${ariaLabel} — danh sách bài tập`}
            height={scrollHeight}
            items={assignments}
            renderPage={(items) => (
              <ol
                role="list"
                className="cbt-surface divide-y divide-slate-900/[0.06] overflow-hidden"
              >
                {items.map((exercise) => (
                  <AssignmentRow key={exercise.id} exercise={exercise} href={workHref(exercise)} />
                ))}
              </ol>
            )}
          />
          {pagination}
        </div>
      )}
    </section>
  )
}
