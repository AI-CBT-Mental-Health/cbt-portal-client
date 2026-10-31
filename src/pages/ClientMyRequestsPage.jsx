import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Button } from '@/components/ui'
import { useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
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
  const { data, isLoading, isError, refetch } = useMyConnectionRequests()
  const cancelMutation = useCancelConnectionRequest()
  const terminateMutation = useTerminateConnectionRequest()
  const acceptSuggestion = useClientAcceptSuggestion()
  const rejectSuggestion = useClientRejectSuggestion()
  const createSupervisionThread = useCreateSupervisionThread()
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const pushToast = useToastStore((s) => s.push)
  const navigate = useNavigate()

  const requests = useMemo(() => data?.requests ?? [], [data])
  const sorted = useMemo(() => sortRequests(requests), [requests])
  const { awaiting, active, closed } = useMemo(() => summarizeRequests(requests), [requests])
  const pendingCount = filterPending(requests).length

  const handleCancel = async (id) => {
    if (!window.confirm('Bạn có chắc muốn huỷ yêu cầu kết nối này?')) return
    try {
      await cancelMutation.mutateAsync({ id })
    } catch (err) {
      window.alert(err?.message || 'Không thể huỷ yêu cầu, vui lòng thử lại.')
    }
  }

  const handleTerminate = async (id, displayName) => {
    const reason = window.prompt(
      `Bạn đang ngắt kết nối với ${displayName}.\n` +
        'Bạn có thể chia sẻ lý do (không bắt buộc) — giúp hệ thống hỗ trợ tốt hơn:',
    )
    if (reason === null) return
    const ok = window.confirm(
      'Sau khi ngắt kết nối, bạn có thể gửi yêu cầu mới tới tham vấn viên khác. Tiếp tục?',
    )
    if (!ok) return
    try {
      await terminateMutation.mutateAsync({ id, reason: reason || null })
    } catch (err) {
      window.alert(err?.message || 'Không thể ngắt kết nối, vui lòng thử lại.')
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
  const handleRejectSuggestion = async (id) => {
    if (!window.confirm('Bạn có chắc muốn từ chối tham vấn viên này?')) return
    try {
      await rejectSuggestion.mutateAsync({ id })
      pushToast('info', 'Đã từ chối đề xuất. Bạn có thể gửi yêu cầu tới tham vấn viên khác.')
    } catch (err) {
      pushToast('error', err?.message || 'Không thể từ chối đề xuất, vui lòng thử lại.')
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
          <ol
            className="cbt-surface cbt-reveal divide-y divide-slate-900/[0.06] overflow-hidden"
            role="list"
            aria-label="Danh sách yêu cầu kết nối"
          >
            {sorted.map((r) => (
              <RequestRow
                key={r.id}
                request={r}
                onCancel={handleCancel}
                onTerminate={handleTerminate}
                onAcceptSuggestion={handleAcceptSuggestion}
                onRejectSuggestion={handleRejectSuggestion}
                onOpenSupervision={handleOpenSupervision}
                isCancelling={isBusy(cancelMutation, r.id)}
                isTerminating={isBusy(terminateMutation, r.id)}
                isAcceptingSuggestion={isBusy(acceptSuggestion, r.id)}
                isRejectingSuggestion={isBusy(rejectSuggestion, r.id)}
              />
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
