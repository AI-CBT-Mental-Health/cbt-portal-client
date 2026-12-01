import { useQuery } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router-dom'

import {
  Button,
  Input,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui'
import { DateRangePicker } from '@/components/ui/date-range-picker'
import { apiFetch } from '@/core/http/httpClient'
import { ChatThread } from '@/features/chat/ui/ChatThread'
import { CancellationInfo } from '@/features/curricula/ui/ProgramCatalog'
import { SessionHistory } from '@/features/curricula/ui/SessionHistory'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { todayRange } from '@/shared/dateRange'
import { useAuthStore } from '@/stores/authStore'

const STATUS = {
  all: 'Tất cả trạng thái',
  scheduled: 'Đã lên lịch',
  in_progress: 'Đang diễn ra',
  completed: 'Đã hoàn thành',
  cancelled: 'Đã hủy',
  'no-show': 'Vắng mặt',
}
export function SupervisorSessionsPage() {
  const { sessionId } = useParams()
  return sessionId ? <SessionInspection sessionId={sessionId} /> : <InspectionList />
}
function InspectionList() {
  const today = todayRange()
  const [params, setParams] = useSearchParams({
    from: `${today.from}T00:00:00+07:00`,
    to: `${today.to}T23:59:59.999+07:00`,
  })
  const changeRange = (range) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    range.from ? next.set('from', `${range.from}T00:00:00+07:00`) : next.delete('from')
    range.to ? next.set('to', `${range.to}T23:59:59.999+07:00`) : next.delete('to')
    setParams(next, { replace: true })
  }
  const page = Math.max(1, Number(params.get('page')) || 1)
  const update = (key, value) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    value ? next.set(key, value) : next.delete(key)
    setParams(next, { replace: true })
  }
  const query = new URLSearchParams(params)
  const pageSize = [20, 50, 100, 200].includes(Number(params.get('limit')))
    ? Number(params.get('limit'))
    : 20
  query.set('limit', String(pageSize))
  query.set('page', String(page))
  const { data, isLoading, error } = useQuery({
    queryKey: ['session-inspections', query.toString()],
    queryFn: () => apiFetch(`/sessions/inspections?${query}`),
  })
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 py-6">
      <ClientPageHeader
        title="Phiên điều trị"
        description="Thẩm tra từng buổi làm việc giữa khách hàng và tham vấn viên, theo chương trình điều trị."
      />
      <section aria-label="Bộ lọc phiên điều trị" className="cbt-surface space-y-4 p-4 sm:p-5">
        <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_220px]">
          <div className="min-w-0 space-y-2">
            <label htmlFor="inspection-search" className="block text-sm font-medium text-slate-700">
              Tìm phiên điều trị
            </label>
            <Input
              id="inspection-search"
              type="search"
              aria-label="Tìm phiên điều trị"
              placeholder="Tên, mã khách hàng, tham vấn viên, chương trình"
              value={params.get('search') || ''}
              onChange={(e) => update('search', e.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-2">
            <label htmlFor="inspection-status" className="block text-sm font-medium text-slate-700">
              Trạng thái
            </label>
            <Select
              value={params.get('status') || 'all'}
              onValueChange={(v) => update('status', v === 'all' ? '' : v)}
            >
              <SelectTrigger
                id="inspection-status"
                aria-label="Trạng thái phiên"
                className="h-11 w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(STATUS).map(([id, label]) => (
                  <SelectItem key={id} value={id}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="grid items-end gap-4 border-t border-slate-100 pt-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="space-y-2">
            <label htmlFor="inspection-range" className="block text-sm font-medium text-slate-700">
              Khoảng thời gian
            </label>
            <DateRangePicker
              id="inspection-range"
              value={{
                from: params.get('from')?.slice(0, 10) || '',
                to: params.get('to')?.slice(0, 10) || '',
              }}
              onChange={changeRange}
            />
          </div>
          <Button
            variant="outline"
            className="h-11"
            disabled={!['search', 'status', 'from', 'to'].some((key) => params.get(key))}
            onClick={() =>
              setParams({
                from: `${today.from}T00:00:00+07:00`,
                to: `${today.to}T23:59:59.999+07:00`,
              })
            }
          >
            Xóa bộ lọc
          </Button>
        </div>
      </section>
      {isLoading ? (
        <p role="status">Đang tải phiên…</p>
      ) : error ? (
        <p role="alert">{error.message}</p>
      ) : (
        <>
          <p className="text-sm text-slate-500">
            {data.total} phiên · Trang {page}
          </p>
          {data.sessions.length ? (
            <ScrollView
              label="Danh sách phiên điều trị"
              height="min(65dvh,640px)"
              items={data.sessions}
              renderPage={(items) => (
                <ul className="space-y-3">
                  {items.map((s) => (
                    <li key={s.id}>
                      <Link
                        to={`/supervisor/sessions/${encodeURIComponent(s.id)}`}
                        className="cbt-surface block p-5 hover:bg-slate-50"
                      >
                        <div className="flex flex-wrap justify-between gap-2">
                          <h2 className="font-semibold">
                            {s.courseTitle || s.title || 'Phiên điều trị'} · Buổi{' '}
                            {s.sessionNumber || '—'}
                          </h2>
                          <span className="text-xs font-medium text-brand-700">
                            {STATUS[s.status] || s.status}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-600">
                          {s.clientName || 'Khách hàng'} {s.clientCode} · Tham vấn viên:{' '}
                          {s.therapistName || '—'}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          {s.scheduledAt
                            ? new Date(s.scheduledAt).toLocaleString('vi-VN')
                            : 'Chưa đặt giờ'}{' '}
                          · {s.durationMin} phút
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            />
          ) : (
            <p className="cbt-surface p-8 text-center text-slate-500">Không có phiên phù hợp.</p>
          )}
          <ListPagination
            page={page}
            total={data.total}
            pageSize={pageSize}
            onPageSizeChange={(size) => update('limit', String(size))}
            onPageChange={(next) =>
              setParams((current) => {
                const updated = new URLSearchParams(current)
                updated.set('page', String(next))
                return updated
              })
            }
          />
        </>
      )}
    </div>
  )
}
function SessionInspection({ sessionId }) {
  const user = useAuthStore((s) => s.user)
  const { data, isLoading, error } = useQuery({
    queryKey: ['session-inspection', sessionId],
    queryFn: () => apiFetch(`/sessions/inspections/${encodeURIComponent(sessionId)}`),
  })
  if (isLoading)
    return (
      <p role="status" className="p-6">
        Đang tải hồ sơ phiên…
      </p>
    )
  if (error)
    return (
      <p role="alert" className="p-6">
        {error.message}
      </p>
    )
  const { session, room, enrollment } = data
  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 py-6">
      <Link to="/supervisor/sessions" className="text-sm text-brand-700">
        ← Danh sách phiên điều trị
      </Link>
      <ClientPageHeader
        title={`${data.curriculum?.title || session.title || 'Phiên điều trị'} · Buổi ${session.sessionNumber || '—'}`}
        description={`${data.client?.nickname || 'Khách hàng'} · Tham vấn viên: ${data.therapist?.nickname || '—'}`}
      />
      <section className="cbt-surface space-y-3 p-5">
        <p>
          {session.scheduledAt
            ? new Date(session.scheduledAt).toLocaleString('vi-VN')
            : 'Chưa đặt giờ'}{' '}
          · {session.durationMin} phút · {STATUS[session.status] || session.status}
        </p>
        <p className="text-sm text-slate-500">Chế độ thẩm tra · Chỉ đọc</p>
        {enrollment && <CancellationInfo enrollment={enrollment} />}
        {session.clientId && session.courseId && (
          <Link
            className="inline-block text-sm font-semibold text-brand-700"
            to={`/supervisor/clients/${encodeURIComponent(session.clientId)}/courses/${encodeURIComponent(session.courseId)}?sessionNumber=${session.sessionNumber}&appointmentId=${encodeURIComponent(session.id)}`}
          >
            Xem chương trình và phiên điều trị →
          </Link>
        )}
      </section>
      <section className="cbt-surface overflow-hidden">
        <h2 className="border-b border-slate-900/[0.06] p-5 font-semibold">Hội thoại của phiên</h2>
        {room ? (
          <>
            <p className="px-5 pt-4 text-xs text-slate-500">
              Hội thoại được lưu theo từng phiên để thẩm tra. Bạn đang xem ở chế độ chỉ đọc.
            </p>
            <div className="h-[min(65dvh,600px)] min-h-80">
              <ChatThread
                learningRoom
                threadId={room.chatThreadId}
                currentUserId={user?.id}
                readOnlyOverride
              />
            </div>
          </>
        ) : (
          <p className="p-6 text-sm text-slate-500">Phiên này chưa có phòng hội thoại được mở.</p>
        )}
        <SessionHistory sessionId={sessionId} calls={data.calls} recordings={data.recordings} />
      </section>
    </div>
  )
}
