import { MessageCircle, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  Badge,
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
  UserAvatar,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { useMyClients } from '@/features/clients/data/useMyClients'
import { SEVERITY_RANK, clientSeverity, needsSafetyWatch } from '@/shared/constants/severity'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { getCurrentUser } from '@/stores/authStore'
import { useDossierStore } from '@/stores/dossierStore'

/**
 * @file TherapistClientsPage — roster khách hàng của tham vấn viên.
 *
 * Nhân vật chính: danh sách khách hàng xếp theo mức độ nặng. Mỗi hàng dẫn
 * đầu bằng mức độ nặng tô màu mức độ (thứ tham vấn viên quét mắt đầu
 * tiên), tên + mức độ + số buổi ở giữa, và một nút tinted "Mở chat".
 * Bộ lọc là segmented control (shadcn Button), bấm hàng mở hồ sơ (Drawer).
 *
 * Logic nghiệp vụ:
 *  - Sắp theo SEVERITY_RANK (nặng nhất lên đầu).
 *  - needsSafetyWatch cho filter "Cần lưu ý".
 *  - threadByClientId map cho CTA "Mở chat" / "Tạo chat".
 *  - 2 tab: "Của tôi" (assigned) + "Bệnh nhân chờ" (unassigned).
 */

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'attention', label: 'Cần lưu ý' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'inactive', label: 'Tạm dừng' },
]

/**
 * Phase D — bác sĩ không tự duyệt/nhận bệnh nhân nên không thấy tab
 * "Bệnh nhân chờ". Việc phân công là quyết định của giám sát viên
 * (trang "Phân công" của supervisor).
 */
const ALL_TABS = [
  { id: 'mine', label: 'Của tôi' },
  { id: 'unassigned', label: 'Bệnh nhân chờ' },
]

export function TherapistClientsPage() {
  const [tab, setTab] = useState('mine')
  const [filter, setFilter] = useState('all')
  const [claimTarget, setClaimTarget] = useState(null)
  const navigate = useNavigate()
  const openClient = (id) => navigate(`/therapist/clients/${encodeURIComponent(id)}`)
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const {
    clients: clientsData,
    isLoading,
    fetchNextPage: fetchNextClients,
    hasNextPage: hasNextClients,
    isFetchingNextPage: isFetchingNextClients,
  } = useMyClients()
  const {
    clients: unassignedData,
    isLoading: isLoadingUnassigned,
    fetchNextPage: fetchNextUnassigned,
    hasNextPage: hasNextUnassigned,
    isFetchingNextPage: isFetchingNextUnassigned,
  } = useUnassignedClients()
  // Map clientId → threadId để hiển thị nút "Mở chat" ngay trong danh sách.
  const { threads: chatData } = useChatThreads()

  const user = getCurrentUser()
  /**
   * Phase D — bác sĩ KHÔNG tự nhận bệnh nhân.
   *
   * Việc gán bệnh nhân cho bác sĩ là quyết định của giám sát viên (xem
   * `assertCounselorCannotSelfAccept` ở BE). Bác sĩ chỉ xem danh sách chờ
   * phân công ở chế độ chờ duyệt; chỉ supervisor/admin mới gán được.
   */
  const canClaim = user?.role === 'supervisor' || user?.role === 'admin'

  /**
   * Bác sĩ không thấy tab "Bệnh nhân chờ" — việc phân công là quyết định của
   * giám sát viên. Supervisor/admin vẫn thấy để theo dõi pool chưa gán.
   */
  const visibleTabs = useMemo(
    () => (canClaim ? ALL_TABS : ALL_TABS.filter((t) => t.id === 'mine')),
    [canClaim],
  )

  /**
   * Auto-mở Drawer khi vào trang này với `openClientId` từ dossier store —
   * counselor bấm icon "Mở hồ sơ bệnh nhân" trên header chat sẽ navigate
   * sang đây và Drawer mở sẵn với client tương ứng. Sau khi sync xong,
   * gọi clear() để lần sau vào trang bình thường không tự mở nhầm.
   *
   * Dùng pattern "adjusting state when a prop/store value changes" — React
   * không khuyến khích setState trong useEffect vì gây cascading render.
   * (https://react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes)
   */
  const openClientId = useDossierStore((s) => s.openClientId)
  const clearDossier = useDossierStore((s) => s.clear)
  useEffect(() => {
    if (openClientId) {
      clearDossier()
      navigate(`/therapist/clients/${encodeURIComponent(openClientId)}`)
    }
  }, [openClientId, clearDossier, navigate])

  const clients = useMemo(() => {
    const list = (clientsData || []).map((c) => ({ ...c }))
    // Sắp theo mức độ nặng trước: tham vấn viên cần thấy ca nặng nhất lên đầu.
    return list.sort(
      (a, b) => (SEVERITY_RANK[clientSeverity(a)] ?? 9) - (SEVERITY_RANK[clientSeverity(b)] ?? 9),
    )
  }, [clientsData])

  // Map clientId → threadId (chat 1-1 giữa counselor & client).
  const threadByClientId = useMemo(() => {
    const map = new Map()
    for (const t of chatData || []) map.set(t.clientId, t)
    return map
  }, [chatData])

  const unassigned = useMemo(
    () =>
      (unassignedData || [])
        .slice()
        .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [unassignedData],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return clients
    if (filter === 'attention') return clients.filter(needsSafetyWatch)
    return clients.filter((c) => c.status === filter)
  }, [clients, filter])

  const attentionCount = clients.filter(needsSafetyWatch).length

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Khách hàng"
        em="của tôi"
        description={
          attentionCount > 0
            ? `${attentionCount} khách hàng cần lưu ý an toàn. Ca nặng nhất luôn ở đầu danh sách.`
            : 'Ca nặng nhất luôn ở đầu danh sách. Chọn một khách hàng để mở hồ sơ.'
        }
      />

      <div className="flex flex-col gap-3">
        {visibleTabs.length > 1 && (
          <EditorialTabBar
            tabs={visibleTabs.map((t) => ({
              id: t.id,
              label: `${t.label} (${t.id === 'mine' ? clients.length : unassigned.length})`,
            }))}
            active={tab}
            onChange={setTab}
          />
        )}
        {tab === 'mine' && (
          <EditorialTabBar
            tabs={FILTERS.map((f) => ({
              id: f.id,
              label:
                f.id === 'all'
                  ? `${f.label} (${clients.length})`
                  : f.id === 'attention' && attentionCount > 0
                    ? `${f.label} (${attentionCount})`
                    : f.label,
            }))}
            active={filter}
            onChange={setFilter}
            counter={{ count: visible.length, suffix: 'người' }}
          />
        )}
      </div>

      {tab === 'mine' ? (
        isLoading ? (
          <EditorialEmpty eyebrow="Đang tải" message="Đang lấy danh sách khách hàng." />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            icon={Users}
            eyebrow={clients.length === 0 ? 'Chưa có khách hàng' : 'Không có kết quả'}
            message={
              clients.length === 0
                ? 'Khách hàng sẽ xuất hiện ở đây khi giám sát viên phân công cho bạn.'
                : 'Thử đổi sang bộ lọc khác.'
            }
            cta={
              clients.length > 0 ? (
                <Button variant="tinted" size="sm" onClick={() => setFilter('all')}>
                  Xem tất cả
                </Button>
              ) : null
            }
          />
        ) : (
          <EditorialSection title="Danh sách" animationDelay={120}>
            {/* Khung cuộn cố định: chiều cao section không phình theo số
                bệnh nhân — danh sách tự cuộn trong 1 khung (ListView). */}
            <EditorialRowList
              scroll="Danh sách khách hàng"
              stagger={140}
              increment={50}
              onLoadMore={fetchNextClients}
              hasMore={hasNextClients}
              isLoadingMore={isFetchingNextClients}
            >
              {visible.map((c) => {
                // Mức độ chuẩn hoá từ hồ sơ 5P — dùng 1 biến cho viền đỏ,
                // màu nhãn, badge và bộ lọc để không lệch nhau.
                const sev = clientSeverity(c)
                const needsAttention = needsSafetyWatch(c)
                const thread = threadByClientId.get(c.id)
                const handleOpenChat = (e) => {
                  e.stopPropagation()
                  if (thread) {
                    setActiveThread({
                      threadId: thread.id,
                      clientId: thread.clientId,
                      clientAlias: thread.clientAlias,
                    })
                    navigate('/therapist/chat')
                  } else {
                    openClient(c.id)
                  }
                }
                const handleKeyDown = (e) => {
                  // Ignore keys bubbling from the nested chat button.
                  if (e.target !== e.currentTarget) return
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openClient(c.id)
                  }
                }
                return (
                  <EditorialRow key={c.id} interactive>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Mở hồ sơ ${clientDisplayName(c)}`}
                      onClick={() => openClient(c.id)}
                      onKeyDown={handleKeyDown}
                      className="flex items-center gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                    >
                      {/* Ảnh khách hàng dẫn đầu mỗi hàng — tham vấn viên nhận
                          diện bệnh nhân bằng mặt, mức độ nặng chuyển xuống
                          dòng meta để không chiếm cột hẹp 64px gây khoảng trắng. */}
                      <div className="relative shrink-0">
                        <UserAvatar
                          src={c.avatar ?? null}
                          name={clientDisplayName(c)}
                          size={40}
                          fallbackClassName="text-[13px] font-semibold text-white bg-brand-600"
                        />
                        {needsAttention && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-medium text-slate-900">
                          {clientDisplayName(c)}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-semibold" style={{ color: severityColor(sev) }}>
                            {severityLabel(sev)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {c.totalSessions ?? 0} buổi
                            {c.lastSessionAt ? ` · ${c.lastSessionAt.slice(0, 10)}` : ''}
                          </span>
                          {c.status && c.status !== 'active' && (
                            <Badge variant="warning" className="ml-1">
                              {c.status === 'inactive' ? 'Tạm dừng' : c.status}
                            </Badge>
                          )}
                        </div>
                      </div>

                      <Button
                        variant="tinted"
                        size="sm"
                        onClick={handleOpenChat}
                        data-testid="open-chat-button"
                        className="shrink-0"
                      >
                        <MessageCircle aria-hidden="true" />
                        {thread ? 'Mở chat' : 'Tạo chat'}
                      </Button>
                    </div>
                  </EditorialRow>
                )
              })}
            </EditorialRowList>
          </EditorialSection>
        )
      ) : (
        /* Tab Bệnh nhân chờ (Phase 5A) */
        <UnassignedTab
          clients={unassigned}
          isLoading={isLoadingUnassigned}
          canClaim={canClaim}
          onClaim={(c) => setClaimTarget(c)}
          onLoadMore={fetchNextUnassigned}
          hasMore={hasNextUnassigned}
          isLoadingMore={isFetchingNextUnassigned}
        />
      )}

      <AssignCounselorModal
        open={!!claimTarget}
        onClose={() => setClaimTarget(null)}
        client={claimTarget}
        mode="claim"
      />
    </div>
  )
}

/**
 * Tab con — danh sách bệnh nhân CHƯA có counselor.
 *
 * Phase D — bác sĩ KHÔNG tự nhận bệnh nhân (việc gán là quyết định của
 * giám sát viên). Chỉ supervisor/admin mới thấy nút "Gán"; bác sĩ thấy
 * trạng thái "Chờ giám sát duyệt".
 */
function UnassignedTab({
  clients,
  isLoading,
  canClaim,
  onClaim,
  onLoadMore,
  hasMore,
  isLoadingMore,
}) {
  if (isLoading) {
    return <EditorialEmpty eyebrow="Đang tải" message="Đang tìm bệnh nhân chờ." />
  }
  if (clients.length === 0) {
    return (
      <EditorialEmpty
        icon={Users}
        eyebrow="Không có ai chờ"
        message="Khi một bệnh nhân bị gỡ counselor hoặc bệnh nhân mới đăng ký mà chưa được phân công, họ sẽ xuất hiện ở đây."
      />
    )
  }
  return (
    <EditorialSection title="Bệnh nhân chờ" animationDelay={120}>
      {/* Khung cuộn cố định: chiều cao section không phình theo số bệnh
          nhân — danh sách tự cuộn trong 1 khung (ListView). */}
      <EditorialRowList
        stagger={140}
        increment={50}
        scroll="Danh sách bệnh nhân chờ"
        onLoadMore={onLoadMore}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
      >
        {clients.map((c) => {
          const sev = clientSeverity(c)
          return (
            <EditorialRow key={c.id}>
              <div className="flex items-center gap-4">
                <div className="relative shrink-0">
                  <UserAvatar
                    src={c.avatar ?? null}
                    name={clientDisplayName(c)}
                    size={40}
                    fallbackClassName="text-[13px] font-semibold text-white bg-brand-600"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium text-slate-900">
                    {clientDisplayName(c)}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span className="font-semibold" style={{ color: severityColor(sev) }}>
                      {severityLabel(sev)}
                    </span>
                    {c.anonCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{c.anonCode}</span>
                      </>
                    )}
                  </div>
                </div>
                {/*
                    Phase D — bác sĩ KHÔNG tự nhận bệnh nhân. Việc gán bệnh
                    nhân là quyết định của giám sát viên (xem
                    `assertCounselorCannotSelfAccept` ở BE). Chỉ
                    supervisor/admin mới gán được.
                  */}
                {canClaim ? (
                  <Button
                    variant="tinted"
                    size="sm"
                    onClick={() => onClaim(c)}
                    className="shrink-0"
                  >
                    <UserPlus aria-hidden="true" />
                    Gán
                  </Button>
                ) : (
                  <span
                    className="inline-flex shrink-0 items-center gap-1.5 text-xs text-slate-500"
                    title="Yêu cầu phải được giám sát viên duyệt trước khi bạn được gán bệnh nhân"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Chờ giám sát duyệt
                  </span>
                )}
              </div>
            </EditorialRow>
          )
        })}
      </EditorialRowList>
    </EditorialSection>
  )
}
