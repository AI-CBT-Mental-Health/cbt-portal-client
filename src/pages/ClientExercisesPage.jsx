import { useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'

import { useMyExercisesPage } from '@/features/clinical/data/useMyExercises'
import { workHrefOf } from '@/features/curricula/domain/clientWorkRoute'
import { AssignmentCalendar } from '@/features/curricula/ui/AssignmentCalendar'
import { ClientAssignmentList } from '@/features/curricula/ui/ClientAssignmentList'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { SegmentedControl } from '@/shared/components/SegmentedControl'

/** Bài mỗi trang của danh sách — BE chặn tối đa 200. */
const LIST_PAGE_SIZE = 20
/**
 * Lịch cần toàn bộ bài để đánh dấu ngày, nhưng vẫn phải **có biên**: lấy 1
 * trang lớn nhất BE cho phép thay vì tải vô hạn.
 */
const CALENDAR_LIMIT = 200
const TABS = ['list', 'calendar']

/**
 * @file ClientExercisesPage — danh sách bài tập được giao.
 *
 * Mặc định là **list cơ bản**: mỗi bài một hàng (tiêu đề, trạng thái, hạn nộp,
 * thời điểm giao), bấm vào hàng mở trang làm bài riêng
 * (`/client/assignments/:exerciseId/work`). Lịch chỉ là chế độ xem phụ — trước
 * đây trang mở thẳng worksheet của bài được chọn ngay trong trang, làm trang
 * dài và khó quay lại.
 *
 * ## Trạng thái xem nằm trong URL
 *
 * Tab, trang, số bài mỗi trang và cả chế độ lịch (tháng/tuần/ngày/danh sách,
 * ngày đang xem, bộ lọc) đều ghi vào query string. Nhờ vậy bấm một bài rồi
 * "Quay lại" trả về **đúng tab, đúng ngày, đúng trang** thay vì rơi về list
 * trang 1 của hôm nay; tải lại trang (F5) cũng không mất vị trí đang xem.
 *
 * ## Phân trang ở cả hai phía
 *
 * `GET /exercises` trả `{ exercises, total, counts, page, limit, hasMore }`.
 * Danh sách bài của một bệnh nhân đi trị liệu dài ngày có thể lên hàng trăm
 * dòng — tải hết một lần làm payload nặng và render chậm, nên FE giữ `page`
 * trong state, `ListPagination` đổi trang, còn list cuộn trong `ScrollView`
 * (khung cố định + scroll snap) như mọi list khác của portal.
 */
export function ClientExercisesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  // `useState` giữ số bài mỗi trang trong phiên: đổi cỡ trang không cần URL.
  const [pageSize, setPageSize] = useState(LIST_PAGE_SIZE)

  const view = TABS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'list'
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)

  /** Ghi nhiều khoá vào URL cùng lúc, giữ nguyên các khoá không đụng tới. */
  const update = (patch) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(patch)) {
          if (value == null || value === '') next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )

  const list = useMyExercisesPage({ page, limit: pageSize, enabled: view === 'list' })
  // Lịch chỉ tải khi thực sự mở tab lịch — mở trang mặc định không tốn request.
  const calendar = useMyExercisesPage({
    page: 1,
    limit: CALENDAR_LIMIT,
    enabled: view === 'calendar',
  })

  const active = view === 'list' ? list : calendar
  const isLoading = active.isLoading
  const error = active.error
  const assignments = active.data?.exercises || []
  const total = active.data?.total ?? 0
  const counts = active.data?.counts ?? {}
  const doneCount = (counts.submitted ?? 0) + (counts.graded ?? 0)
  const isFetching = active.isFetching

  /**
   * Thông báo cũ trỏ tới `/client/exercises?exerciseId=…` — chuyển thẳng sang
   * trang làm bài riêng của bài đó thay vì dừng ở danh sách.
   */
  const requested = searchParams.get('exerciseId')
  if (requested)
    return <Navigate replace to={`/client/assignments/${encodeURIComponent(requested)}/work`} />

  const changeView = (next) => update({ tab: next === 'list' ? null : next })
  /** Vị trí hiện tại, để trang làm bài quay lại đúng chỗ này. */
  const here = `${location.pathname}${location.search}`

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Bài tập của tôi"
        description="Theo dõi hạn nộp, tài liệu và trạng thái bài làm của bạn."
      />
      {isLoading ? (
        <p role="status">Đang tải bài tập…</p>
      ) : error ? (
        <p role="alert">{error.message}</p>
      ) : (
        <>
          <SegmentedControl
            ariaLabel="Cách xem bài tập"
            idPrefix="client-exercises"
            value={view}
            onChange={changeView}
            className="max-w-xs"
            options={[
              { id: 'list', label: 'Danh sách', count: total },
              { id: 'calendar', label: 'Lịch' },
            ]}
          />
          {view === 'list' ? (
            <ClientAssignmentList
              assignments={assignments}
              totalCount={total}
              doneCount={doneCount}
              title="Tất cả bài được giao"
              ariaLabel="Danh sách bài tập được giao"
              emptyLabel="Chưa có bài tập được giao."
              workHref={(exercise) => workHrefOf(exercise, here)}
              pagination={
                <ListPagination
                  page={page}
                  total={total}
                  pageSize={pageSize}
                  onPageChange={(next) => update({ page: next === 1 ? null : next })}
                  onPageSizeChange={(next) => {
                    setPageSize(next)
                    update({ page: null })
                  }}
                  isFetching={isFetching}
                />
              }
            />
          ) : (
            <AssignmentCalendar key="calendar" assignments={assignments} />
          )}
        </>
      )}
    </div>
  )
}
