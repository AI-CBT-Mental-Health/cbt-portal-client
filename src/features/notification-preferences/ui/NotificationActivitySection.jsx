import { History } from 'lucide-react'
import { useEffect, useState } from 'react'

import { getNotificationLogs } from '../data/notificationApi'
import { notificationChannels, notificationTitle } from '../data/notificationLabels'

import { Button } from '@/components/ui'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'

/**
 * @file NotificationActivitySection — lịch sử thông báo của người dùng.
 *
 * ## Phân trang ở CẢ HAI ĐẦU
 *
 * `GET /notifications/logs` nhận `page`/`limit` và trả `total`, nên trang này
 * không kéo cả bảng log về một lần. `ScrollView` lo khung cuộn + chia trang
 * theo chiều cao thật của từng row, `ListPagination` lo điều hướng giữa các
 * trang server.
 *
 * Đây là list dài vô hạn theo thời gian sử dụng, nên phân trang server là
 * điều kiện để trang không phình ra hàng nghìn dòng.
 */

/** Trạng thái log -> nhãn tiếng Việt + tông màu (nền nhạt, chữ đậm đủ tương phản). */
const LOG_STATUS = {
  sent: { label: 'Đã gửi', tone: 'bg-emerald-50 text-emerald-800' },
  failed: { label: 'Thất bại', tone: 'bg-rose-50 text-rose-800' },
  skipped: { label: 'Bỏ qua', tone: 'bg-slate-100 text-slate-700' },
}
const LOG_STATUS_FALLBACK = { label: 'Đang chờ', tone: 'bg-amber-50 text-amber-800' }

/** Số bản ghi mỗi trang — cùng bậc với lựa chọn mặc định của `ListPagination`. */
const DEFAULT_PAGE_SIZE = 20

/**
 * Trạng thái tải được SUY RA từ `key` thay vì `setLoading(true)` trong effect.
 *
 * Gọi `setState` đồng bộ ngay đầu effect sẽ tạo thêm một vòng render mỗi lần
 * đổi trang (React coi đó là cascading render). Ở đây `key` mô tả chính xác
 * bộ tham số của kết quả đang giữ; lệch với tham số hiện tại = đang tải.
 */
const INITIAL_RESULT = { key: null, logs: [], total: 0, error: null }

export function NotificationActivitySection() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [reloadToken, setReloadToken] = useState(0)
  const [result, setResult] = useState(INITIAL_RESULT)

  const requestKey = `${page}|${pageSize}|${reloadToken}`
  const loading = result.key !== requestKey
  /**
   * Skeleton CHỈ ở lần tải đầu.
   *
   * Đổi trang mà thay cả list bằng skeleton thì `ListPagination` cũng unmount
   * theo → người dùng mất luôn nút chuyển trang giữa lúc chờ. Giữ list cũ,
   * `ListPagination` nhận `isFetching` để tự disable các nút.
   */
  const showSkeleton = loading && result.key === null

  useEffect(() => {
    // Chặn kết quả của request cũ rơi về sau request mới (đổi trang nhanh).
    let cancelled = false

    getNotificationLogs({ page, limit: pageSize })
      .then((data) => {
        if (cancelled) return
        setResult({
          key: requestKey,
          logs: Array.isArray(data?.logs) ? data.logs : [],
          total: Number.isFinite(Number(data?.total)) ? Number(data.total) : 0,
          error: null,
        })
      })
      .catch((err) => {
        if (cancelled) return
        setResult({
          key: requestKey,
          logs: [],
          total: 0,
          error: err instanceof Error ? err.message : 'Không tải được lịch sử thông báo.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [page, pageSize, requestKey])

  return (
    <section aria-labelledby="notif-activity">
      <h2
        id="notif-activity"
        className="mb-3 px-1 text-2xl font-bold tracking-[-0.02em] text-slate-900"
      >
        Hoạt động gần đây
      </h2>

      {showSkeleton ? (
        <div className="cbt-surface h-56 animate-pulse" aria-hidden="true" />
      ) : result.error ? (
        <div className="cbt-surface px-5 py-4 text-sm text-slate-700" role="alert">
          {result.error}{' '}
          <Button
            variant="link"
            onClick={() => setReloadToken((token) => token + 1)}
            className="h-auto p-0 font-semibold text-brand-700 underline"
          >
            Thử tải lại
          </Button>
        </div>
      ) : result.logs.length === 0 ? (
        <div className="cbt-surface ed-fade flex flex-col items-center px-6 py-12 text-center">
          <History className="h-10 w-10 text-slate-300" strokeWidth={1.25} aria-hidden="true" />
          <p className="mt-4 text-lg font-semibold text-slate-800">Chưa có thông báo nào.</p>
          <p className="mt-1 text-sm text-slate-600">
            Thông báo gửi tới bạn sẽ được ghi lại ở đây.
          </p>
        </div>
      ) : (
        <>
          <ScrollView
            // Đổi trang server → dựng lại khung: số đo chiều cao row của trang
            // cũ không còn đúng, và người dùng phải thấy đầu trang mới.
            key={requestKey}
            label="Lịch sử thông báo"
            height="min(60vh, 520px)"
            items={result.logs}
            renderPage={(pageLogs) => (
              <ul
                className="cbt-surface divide-y divide-slate-900/[0.06]"
                role="list"
                aria-label="Lịch sử thông báo"
              >
                {pageLogs.map((log) => {
                  const status = LOG_STATUS[log.status] ?? LOG_STATUS_FALLBACK
                  return (
                    <li
                      key={log.id}
                      className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3.5 sm:px-6"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-base font-medium text-slate-900">
                          {notificationTitle(log.eventType)}
                        </div>
                        <div className="mt-0.5 text-sm text-slate-600">
                          {notificationChannels[log.channel] || 'Thông báo'} ·{' '}
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </div>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status.tone}`}
                      >
                        {status.label}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          />
          <ListPagination
            page={page}
            total={result.total}
            pageSize={pageSize}
            // `ListPagination` tự gọi `onPageChange(1)` sau khi đổi cỡ trang.
            onPageSizeChange={setPageSize}
            onPageChange={setPage}
            isFetching={loading}
          />
        </>
      )}
    </section>
  )
}
