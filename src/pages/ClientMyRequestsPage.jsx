import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, ConfirmDialog } from '@/components/ui'
import { useCreateThread, useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
import {
  filterPending,
  useCancelConnectionRequest,
  useClientAcceptSuggestion,
  useClientRejectSuggestion,
  useMyConnectionRequests,
  useTerminateConnectionRequest,
} from '@/features/connection-requests/data/useConnectionRequests'
import {
  PENDING_LIMIT,
  sortRequests,
  summarizeRequests,
} from '@/features/connection-requests/domain/requestStatus'
import { QuotaCard } from '@/features/connection-requests/ui/QuotaCard'
import { RequestRow } from '@/features/connection-requests/ui/RequestRow'
import { ListPagination } from '@/features/list-view/ui/ListPagination'
import { ScrollView } from '@/features/list-view/ui/ScrollView'
import { ClientPageHeader } from '@/shared/components/ClientPageHeader'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

/**
 * ClientMyRequestsPage — bệnh nhân quản lý các yêu cầu kết nối đã gửi.
 *
 * Nhân vật chính: hạn mức yêu cầu đang chờ (đã dùng / tối đa), vì đó là thứ
 * quyết định bệnh nhân có gửi thêm được hay không. Bên dưới là danh sách
 * inset grouped, yêu cầu cần bệnh nhân hành động luôn nằm đầu.
 *
 * Phase D — luồng duyệt của supervisor:
 *  - `pending` + `origin='client'` → đang chờ giám sát viên duyệt.
 *  - `approved` → giám sát viên đã duyệt, bệnh nhân đã được gán bác sĩ.
 *  - `awaiting_client` + `origin='supervisor'` → giám sát viên đề xuất bác sĩ
 *    khác, chờ bệnh nhân đồng ý / từ chối.
 */
export function ClientMyRequestsPage() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const { data, isLoading, isError, isFetching, refetch } = useMyConnectionRequests({
    page,
    limit: pageSize,
  })
  const cancelMutation = useCancelConnectionRequest()
  const terminateMutation = useTerminateConnectionRequest()
  const acceptSuggestion = useClientAcceptSuggestion()
  const rejectSuggestion = useClientRejectSuggestion()
  const createSupervisionThread = useCreateSupervisionThread()
  const createThread = useCreateThread()
  const pushToast = useToastStore((s) => s.push)
  const navigate = useNavigate()
  const openCounselorChat = async (counselorId) => {
    try {
      const thread = await createThread.mutateAsync({ counselorId })
      navigate(`/client/chat/${encodeURIComponent(thread.id)}`)
    } catch (err) {
      pushToast('error', err.message || 'Không mở được cuộc trò chuyện.')
    }
  }
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)

  // Hành động phá huỷ đang chờ xác nhận:
  // { type: 'cancel' | 'terminate' | 'reject', id, displayName, reason }
  const [pendingAction, setPendingAction] = useState(null)

  const requests = useMemo(() => data?.requests ?? [], [data])
  const sorted = useMemo(() => sortRequests(requests), [requests])
  const localSummary = useMemo(() => summarizeRequests(requests), [requests])
  const { awaiting, active, closed } = data?.summary ?? localSummary
  const pendingCount = data?.summary?.pending ?? filterPending(requests).length

  const handleCancel = async () => {
    if (!pendingAction) return
    try {
      await cancelMutation.mutateAsync({ id: pendingAction.id })
    } catch (err) {
      window.alert(err?.message || 'Không thể huỷ yêu cầu, vui lòng thử lại.')
    } finally {
      setPendingAction(null)
    }
  }

  const handleTerminate = async () => {
    if (!pendingAction) return
    try {
      await terminateMutation.mutateAsync({
        id: pendingAction.id,
        reason: pendingAction.reason?.trim() || null,
      })
    } catch (err) {
      window.alert(err?.message || 'Không thể ngắt kết nối, vui lòng thử lại.')
    } finally {
      setPendingAction(null)
    }
  }

  /** Phase D — client đồng ý đề xuất: server gán bác sĩ + mở chat thread. */
  const handleAcceptSuggestion = async (id) => {
    try {
      await acceptSuggestion.mutateAsync({ id })
      pushToast('success', 'Đã đồng ý — bạn được kết nối với tham vấn viên mới.')
    } catch (err) {
      pushToast('error', err?.message || 'Không thể xác nhận đề xuất, vui lòng thử lại.')
    }
  }

  /** Phase D — client từ chối đề xuất của giám sát viên. */
  const handleRejectSuggestion = async () => {
    if (!pendingAction) return
    try {
      await rejectSuggestion.mutateAsync({ id: pendingAction.id })
      pushToast('info', 'Đã từ chối đề xuất. Bạn có thể gửi yêu cầu tới tham vấn viên khác.')
    } catch (err) {
      pushToast('error', err?.message || 'Không thể từ chối đề xuất, vui lòng thử lại.')
    } finally {
      setPendingAction(null)
    }
  }

  /**
   * Mở kênh giám sát để trao đổi với giám sát viên (Phase C).
   * Client chưa làm đánh giá -> BE trả 422 -> hiện toast hướng dẫn.
   */
  const handleOpenSupervision = async () => {
    try {
      const thread = await createSupervisionThread.mutateAsync()
      if (thread) {
        setActiveThread({
          threadId: thread.id,
          clientId: thread.clientId,
          clientAlias: thread.clientAlias,
        })
      }
      navigate('/client/chat')
    } catch (err) {
      pushToast(
        'error',
        err?.response?.data?.message ??
          err?.message ??
          'Không mở được kênh giám sát. Vui lòng thử lại sau.',
      )
    }
  }

  const isBusy = (mutation, id) => mutation.isPending && mutation.variables?.id === id

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 py-6 sm:py-8">
      <ClientPageHeader
        title="Yêu cầu của tôi"
        description={`Theo dõi các yêu cầu kết nối tới tham vấn viên. Bạn có thể gửi tối đa ${PENDING_LIMIT} yêu cầu đang chờ cùng lúc.`}
      />

      <QuotaCard
        used={pendingCount}
        limit={PENDING_LIMIT}
        awaiting={awaiting}
        active={active}
        closed={closed}
      />

      <section aria-labelledby="requests-all">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 px-1">
          <h2 id="requests-all" className="text-2xl font-bold tracking-[-0.02em] text-slate-900">
            Tất cả yêu cầu
          </h2>
          <Link to="/client/counselors">
            <Button variant="outline" size="sm">
              Tìm thêm tham vấn viên
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <p className="py-10 text-center text-sm text-slate-500" role="status">
            Đang tải…
          </p>
        ) : isError ? (
          <div className="cbt-surface bg-rose-50 px-5 py-4 text-sm text-rose-700" role="alert">
            Không tải được danh sách yêu cầu.{' '}
            <Button
              variant="link"
              onClick={() => refetch()}
              className="h-auto p-0 font-semibold text-rose-700 underline"
            >
              Thử lại
            </Button>
          </div>
        ) : sorted.length === 0 ? (
          <div className="cbt-surface ed-fade px-6 py-14 text-center">
            <p className="text-xl font-semibold text-slate-800">Chưa có yêu cầu nào.</p>
            <p className="mt-2 text-sm text-slate-600">
              Khám phá hồ sơ tham vấn viên và gửi yêu cầu kết nối đầu tiên.
            </p>
            <Link to="/client/counselors" className="mt-6 inline-block">
              <Button variant="brand">Tìm tham vấn viên</Button>
            </Link>
          </div>
        ) : (
          // `role="list"`: Tailwind v4 preflight bỏ list-style nên Safari
          // không còn coi <ol> là danh sách.
          <div>
            <ScrollView
              key={page}
              label="Danh sách yêu cầu kết nối"
              items={sorted}
              renderPage={(items) => (
                <ol
                  className="cbt-surface cbt-reveal divide-y divide-slate-900/[0.06] overflow-hidden"
                  role="list"
                  aria-label="Danh sách yêu cầu kết nối"
                >
                  {items.map((r) => (
                    <RequestRow
                      key={r.id}
                      request={r}
                      onOpenChat={openCounselorChat}
                      isOpeningChat={createThread.isPending}
                      onCancel={(id) => setPendingAction({ type: 'cancel', id })}
                      onTerminate={(id, displayName) =>
                        setPendingAction({ type: 'terminate', id, displayName, reason: '' })
                      }
                      onAcceptSuggestion={handleAcceptSuggestion}
                      onRejectSuggestion={(id) => setPendingAction({ type: 'reject', id })}
                      onOpenSupervision={handleOpenSupervision}
                      isCancelling={isBusy(cancelMutation, r.id)}
                      isTerminating={isBusy(terminateMutation, r.id)}
                      isAcceptingSuggestion={isBusy(acceptSuggestion, r.id)}
                      isRejectingSuggestion={isBusy(rejectSuggestion, r.id)}
                    />
                  ))}
                </ol>
              )}
            />
            <ListPagination
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              page={page}
              total={data?.total ?? 0}
              onPageChange={setPage}
              isFetching={isFetching}
            />
          </div>
        )}
      </section>

      <ConfirmDialog
        open={pendingAction?.type === 'cancel'}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleCancel}
        title="Huỷ yêu cầu kết nối"
        prompt="Bạn có chắc muốn huỷ yêu cầu kết nối này?"
        hint="Yêu cầu đang chờ sẽ bị huỷ và không còn được giám sát viên duyệt. Bạn có thể gửi yêu cầu mới bất cứ lúc nào."
        confirmLabel="Huỷ yêu cầu"
        pendingLabel="Đang huỷ…"
        pending={cancelMutation.isPending}
        destructive
      />

      <ConfirmDialog
        open={pendingAction?.type === 'terminate'}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleTerminate}
        title="Ngắt kết nối"
        prompt={
          pendingAction?.displayName
            ? `Ngắt kết nối với ${pendingAction.displayName}?`
            : 'Ngắt kết nối này?'
        }
        hint="Sau khi ngắt kết nối, bạn có thể gửi yêu cầu mới tới tham vấn viên khác."
        confirmLabel="Ngắt kết nối"
        pendingLabel="Đang ngắt…"
        pending={terminateMutation.isPending}
        destructive
      >
        <div className="space-y-1.5">
          <label htmlFor="terminate-reason" className="text-sm font-medium text-slate-700">
            Lý do ngắt kết nối (không bắt buộc)
          </label>
          <textarea
            id="terminate-reason"
            rows={3}
            value={pendingAction?.reason ?? ''}
            onChange={(e) =>
              setPendingAction((prev) => (prev ? { ...prev, reason: e.target.value } : prev))
            }
            placeholder="Chia sẻ lý do giúp hệ thống hỗ trợ tốt hơn…"
            className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          />
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={pendingAction?.type === 'reject'}
        onCancel={() => setPendingAction(null)}
        onConfirm={handleRejectSuggestion}
        title="Từ chối đề xuất"
        prompt="Bạn có chắc muốn từ chối tham vấn viên này?"
        hint="Đề xuất sẽ bị từ chối và bạn có thể gửi yêu cầu tới tham vấn viên khác."
        confirmLabel="Từ chối"
        pendingLabel="Đang từ chối…"
        pending={rejectSuggestion.isPending}
        destructive
      />
    </div>
  )
}
