import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { notificationTitle } from '../data/notificationLabels'
import { notificationTarget } from '../data/notificationTarget'

import { Button } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useAuthStore } from '@/stores/authStore'

export function NotificationInboxPage() {
  const root = useAuthStore(
    (s) =>
      `/${['therapist', 'supervisor', 'admin'].includes(s.user?.role) ? s.user.role : 'client'}`,
  )
  const [unreadOnly, setUnreadOnly] = useState(false)
  const cache = useQueryClient()
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['notifications', 'inbox'],
    queryFn: () => apiFetch('/notifications/inbox'),
    refetchInterval: 30000,
  })
  const read = useMutation({
    mutationFn: (id) =>
      apiFetch(
        id
          ? `/notifications/inbox/${encodeURIComponent(id)}/read`
          : '/notifications/inbox/read-all',
        { method: 'POST' },
      ),
    onSuccess: () => cache.invalidateQueries({ queryKey: ['notifications', 'inbox'] }),
  })
  const items = data?.items || []
  const unread = items.filter((item) => !item.readAt).length
  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Thông báo</h1>
          <p className="mt-2 text-sm text-slate-600">
            {unread} thông báo chưa đọc trong các cập nhật gần đây.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link to={`${root}/notification-settings`}>Giờ nhận và cài đặt</Link>
        </Button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <Button variant={!unreadOnly ? 'brand' : 'outline'} onClick={() => setUnreadOnly(false)}>
            Tất cả
          </Button>
          <Button variant={unreadOnly ? 'brand' : 'outline'} onClick={() => setUnreadOnly(true)}>
            Chưa đọc ({unread})
          </Button>
        </div>
        <Button
          variant="ghost"
          disabled={!unread || read.isPending}
          onClick={() => read.mutate(null)}
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </div>
      {isLoading ? (
        <p role="status">Đang tải thông báo…</p>
      ) : isError ? (
        <Button onClick={() => refetch()}>Tải lại thông báo</Button>
      ) : (
        <ul className="cbt-surface divide-y divide-slate-200">
          {items
            .filter((item) => !unreadOnly || !item.readAt)
            .map((item) => (
              <li
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-4 p-5 ${item.readAt ? '' : 'bg-brand-50/50'}`}
              >
                <div>
                  <p className="font-medium">
                    {!item.readAt && (
                      <span className="mr-2 inline-block h-2 w-2 rounded-full bg-brand-600" />
                    )}
                    {notificationTitle(item.eventType)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {new Date(item.createdAt).toLocaleString('vi-VN')} ·{' '}
                    {item.readAt ? 'Đã đọc' : 'Chưa đọc'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link
                      to={notificationTarget(item, root)}
                      onClick={() => {
                        if (!item.readAt) read.mutate(item.id)
                      }}
                    >
                      Xem chi tiết
                    </Link>
                  </Button>
                  {!item.readAt && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={read.isPending}
                      onClick={() => read.mutate(item.id)}
                    >
                      Đánh dấu đã đọc
                    </Button>
                  )}
                </div>
              </li>
            ))}
          {!items.some((item) => !unreadOnly || !item.readAt) && (
            <li className="p-10 text-center text-slate-500">
              {unreadOnly ? 'Bạn đã đọc hết thông báo.' : 'Chưa có thông báo mới.'}
            </li>
          )}
        </ul>
      )}
      {read.isError && (
        <p role="alert" className="text-sm text-rose-700">
          Chưa lưu được trạng thái đã đọc. Vui lòng thử lại.
        </p>
      )}
    </div>
  )
}
