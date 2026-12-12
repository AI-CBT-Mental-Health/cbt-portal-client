import { CalendarClock, ChevronRight, ClipboardCheck, FileText, Search } from 'lucide-react'
import { useEffect, useId, useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { useTherapistAssignments } from '../data/useTherapistAssignments'
import {
  assignmentDetailHref,
  assignmentTotals,
  isOverdue,
  statusLabelOf,
  statusVariantOf,
} from '../domain/therapistAssignmentDomain'

import {
  Badge,
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Input,
} from '@/components/ui'
import { formatDate } from '@/core/format'
import { withoutBookPages } from '@/features/curricula/domain/bookDisplay'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { cn } from '@/lib/utils'

/**
 * @file Thư viện bài thực hành của tham vấn viên — `/therapist/assignments`.
 *
 * ## Vì sao viết lại
 *
 * Bản cũ mở ra một hộp thư chấm bài (chọn thân chủ → tab Cần chấm/Đã chấm →
 * cột danh sách hẹp + panel chi tiết nhồi điểm, rubric, AI draft, xem tệp
 * trong **cùng một màn hình**). Với người dùng thật, đó là hai công việc khác
 * nhau bị dồn vào một chỗ:
 *
 *  1. **Nhìn toàn cảnh** — hôm nay thân chủ nào còn bài treo, bài nào quá hạn,
 *     bài nào vừa nộp chờ chấm.
 *  2. **Chấm một bài cụ thể** — cần bề ngang cho bảng worksheet, tệp đính kèm
 *     và tiêu chí chấm.
 *
 * Nên trang này chỉ làm việc (1): mỗi bài đã giao là **một hàng** trong danh
 * sách, bấm vào hàng mở trang chi tiết riêng
 * (`/therapist/assignments/:exerciseId`) — đúng mô hình mà trang bài tập của
 * thân chủ đang dùng (`ClientAssignmentList` + `ClientAssignmentWorkPage`),
 * để hai phía của cùng một bài tập nhìn giống nhau.
 *
 * ## Danh sách không kéo dài trang
 *
 * Tham vấn viên theo dõi hàng chục thân chủ trong nhiều tháng → hàng trăm bài.
 * Danh sách nằm trong `ScrollView` (khung cao cố định + scroll snap) và
 * `ListPagination` điều khiển `page`/`limit` của BE, nên chiều cao trang không
 * phụ thuộc số bài.
 *
 * ## Bộ lọc và số đếm
 *
 * Số trên bộ lọc lấy từ `counts` của BE (**toàn bộ** danh sách), không đếm
 * trên trang đang xem — nếu đếm tại chỗ thì "Cần chấm · 3" sẽ sai ngay khi có
 * hơn một trang bài.
 */

/** Số bài mỗi trang — BE chặn tối đa 200. */
const PAGE_SIZE = 20

/** Bộ lọc gộp theo nhóm trạng thái; `status` là chuỗi gửi BE. */
const FILTERS = [
  { id: 'all', label: 'Tất cả', status: undefined },
  { id: 'grading', label: 'Cần chấm', status: 'submitted' },
  // `revision_requested` — bài đang chờ thân chủ nộp lại, xếp cùng nhóm "chờ làm".
  { id: 'waiting', label: 'Chờ làm', status: 'assigned,in_progress,revision_requested' },
  { id: 'graded', label: 'Đã chấm', status: 'graded' },
]

/** Chặn gõ tìm kiếm bắn request mỗi ký tự. */
function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** `description` là HTML — hàng trong list chỉ cần một dòng chữ thuần. */
function previewOf(description) {
  if (!description) return ''
  const text = new DOMParser().parseFromString(String(description), 'text/html').body.textContent
  return withoutBookPages(text ?? '').replace(/\s+/g, ' ').trim()
}

export function TherapistAssignmentLibrary() {
  const location = useLocation()
  const uid = useId()
  // "Cần chấm" là tab mặc định: tham vấn viên mở trang này chủ yếu để xử lý
  // bài vừa nộp. Khi chưa có bài nào chờ chấm, trạng thái rỗng gợi ý chuyển
  // sang "Tất cả" thay vì tự đổi tab ngầm.
  const [filter, setFilter] = useState('grading')
  const [searchInput, setSearchInput] = useState('')
  const search = useDebouncedValue(searchInput)
  const [pageSize, setPageSize] = useState(PAGE_SIZE)
  const [pageState, setPageState] = useState({ key: '', page: 1 })

  const activeFilter = FILTERS.find((item) => item.id === filter) ?? FILTERS[0]
  const filterKey = `${filter}|${search}|${pageSize}`
  const page = pageState.key === filterKey ? pageState.page : 1

  const { data, isLoading, isFetching, error, refetch } = useTherapistAssignments({
    page,
    limit: pageSize,
    status: activeFilter.status,
    search,
  })

  const assignments = data?.exercises ?? []
  const total = data?.total ?? 0
  const totals = useMemo(() => assignmentTotals(data?.counts), [data?.counts])

  // Vị trí hiện tại (kèm query) để trang chi tiết quay lại đúng bộ lọc/trang.
  const here = `${location.pathname}${location.search}`

  const counts = {
    all: totals.all,
    grading: totals.grading,
    waiting: totals.waiting,
    graded: totals.graded,
  }

  const overdue = assignments.filter((exercise) => isOverdue(exercise)).length

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        eyebrow="Thực hành giữa các buổi"
        title="Tài nguyên"
        em="thực hành"
        description={
          totals.grading > 0
            ? `${totals.grading} bài vừa nộp đang chờ bạn chấm. Bấm một bài để xem bài làm và cho điểm.`
            : 'Toàn bộ bài đã giao cho thân chủ. Bấm một bài để xem bài làm, nhận xét và cho điểm.'
        }
      />

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <EditorialStat caption="Đã giao" value={totals.all} icon={FileText} />
        <EditorialStat caption="Cần chấm" value={totals.grading} icon={ClipboardCheck} />
        <EditorialStat caption="Chờ làm" value={totals.waiting} icon={CalendarClock} />
        <EditorialStat caption="Đã chấm" value={totals.graded} icon={ClipboardCheck} />
      </dl>

      <EditorialSection title="Bài đã giao" divider={false} animationDelay={120}>
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <EditorialTabBar
            tabs={FILTERS.map((item) => ({
              id: item.id,
              label: `${item.label}${counts[item.id] ? ` (${counts[item.id]})` : ''}`,
            }))}
            active={filter}
            onChange={setFilter}
          />
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              id={`${uid}-search`}
              aria-label="Tìm bài tập theo tên hoặc tên thân chủ"
              placeholder="Tìm bài tập hoặc thân chủ…"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {error ? (
          <EditorialEmpty
            eyebrow="Không tải được"
            message={error.message || 'Danh sách bài tập đang không phản hồi.'}
            cta={
              <Button variant="tinted" size="sm" onClick={() => refetch()}>
                Thử lại
              </Button>
            }
          />
        ) : isLoading ? (
          <EditorialEmpty eyebrow="Đang tải" message="Đang lấy danh sách bài đã giao." />
        ) : assignments.length === 0 ? (
          <EditorialEmpty
            icon={FileText}
            eyebrow={
              search ? 'Không có kết quả' : filter === 'grading' ? 'Không còn bài chờ chấm' : 'Chưa có bài nào'
            }
            message={
              search
                ? 'Thử từ khoá khác hoặc bỏ bộ lọc đang chọn.'
                : filter === 'grading'
                  ? 'Mọi bài đã nộp đều được chấm xong. Xem toàn bộ bài đã giao để theo dõi tiến độ.'
                  : 'Vào chương trình của một thân chủ và chọn buổi để giao bài thực hành đầu tiên.'
            }
            cta={
              search ? (
                <Button
                  variant="tinted"
                  size="sm"
                  onClick={() => {
                    setSearchInput('')
                    setFilter('all')
                  }}
                >
                  Xoá bộ lọc
                </Button>
              ) : filter === 'grading' ? (
                <Button variant="tinted" size="sm" onClick={() => setFilter('all')}>
                  Xem tất cả bài
                </Button>
              ) : (
                <Button variant="tinted" size="sm" asChild>
                  <Link to="/therapist/clients">Mở danh sách thân chủ</Link>
                </Button>
              )
            }
          />
        ) : (
          <>
            <p className="mb-2 text-xs text-slate-500">
              {overdue > 0 ? `${overdue} bài quá hạn trong trang này · ` : ''}
              {total.toLocaleString('vi-VN')} bài khớp bộ lọc
            </p>
            <ScrollView
              key={`${filterKey}-${page}`}
              label="Danh sách bài thực hành đã giao"
              height="min(64vh, 620px)"
              items={assignments}
              renderPage={(items) => (
                <ol role="list" className="cbt-surface divide-y divide-slate-900/[0.06]">
                  {items.map((exercise) => (
                    <AssignmentRow key={exercise.id} exercise={exercise} from={here} />
                  ))}
                </ol>
              )}
            />
            <ListPagination
              page={page}
              total={total}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPageChange={(next) => setPageState({ key: filterKey, page: next })}
              isFetching={isFetching}
            />
          </>
        )}
      </EditorialSection>
    </div>
  )
}

/**
 * Một hàng bài tập.
 *
 * Cả hàng là **một** `<Link>` (không lồng nút trong nút) — chạm/vuốt trên
 * điện thoại và điều hướng bàn phím hoạt động như một list iOS, và mỗi hàng
 * chỉ có đúng một đích đến là trang chấm bài.
 */
function AssignmentRow({ exercise, from }) {
  const late = isOverdue(exercise)
  const preview = previewOf(exercise.description)
  const client = exercise.clientName || 'Thân chủ'

  return (
    <li>
      <Link
        to={assignmentDetailHref(exercise, from)}
        aria-label={`Mở bài ${withoutBookPages(exercise.title)} của ${client}`}
        className="group flex min-h-16 items-start gap-3 px-4 py-4 transition-colors duration-150 hover:bg-slate-900/[0.035] active:bg-slate-900/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-600 sm:px-5"
      >
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg',
            late ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-700',
          )}
        >
          <FileText size={17} />
        </span>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
            <h3 className="min-w-0 text-[15px] font-semibold leading-snug text-slate-900">
              {withoutBookPages(exercise.title)}
            </h3>
            <span className="flex shrink-0 items-center gap-1.5">
              {late && <Badge variant="danger">Quá hạn</Badge>}
              <Badge variant={statusVariantOf(exercise)}>{statusLabelOf(exercise)}</Badge>
            </span>
          </div>

          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
            <span className="font-medium text-slate-700">{client}</span>
            {exercise.sessionNumber != null && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Buổi {exercise.sessionNumber}</span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="inline-flex items-center gap-1">
              <CalendarClock size={13} aria-hidden="true" />
              {exercise.dueDate
                ? `Hạn ${formatDate(exercise.dueDate)}`
                : 'Không giới hạn hạn nộp'}
            </span>
            {exercise.submittedAt && (
              <>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span>Nộp {formatDate(exercise.submittedAt)}</span>
              </>
            )}
          </p>

          {preview ? (
            <p className="line-clamp-2 break-words text-sm leading-relaxed text-slate-500">
              {preview}
            </p>
          ) : null}
        </div>

        <span className="mt-1 flex shrink-0 items-center gap-1 text-xs font-semibold text-brand-700">
          <span className="hidden sm:inline">
            {exercise.status === 'submitted' ? 'Chấm bài' : 'Xem bài'}
          </span>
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
