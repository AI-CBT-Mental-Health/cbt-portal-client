import { MessageCircle, ShieldCheck, UserPlus, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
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
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { ClientDossierDrawer } from '@/features/clients/ui/ClientDossierDrawer'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useMyClients, useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { SEVERITY_RANK, clientSeverity, needsSafetyWatch } from '@/shared/constants/severity'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { getCurrentUser } from '@/stores/authStore'
import { useDossierStore } from '@/stores/dossierStore'

/**
 * @file TherapistClientsPage — roster khách hàng của tham vấn viên.
 *
 * Nhân vật chính: danh sách khách hàng xếp theo mức độ nặng. Mỗi hàng dẫn
 * đầu bằng điểm PHQ-9 lớn tô màu mức độ (thứ tham vấn viên quét mắt đầu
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
  const [selectedId, setSelectedId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [claimTarget, setClaimTarget] = useState(null)
  const navigate = useNavigate()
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
  const { data: quizData } = useQuizzes()
  const { data: curriculaData } = useCurricula()
  // Hook này tự nạp seed vào store — trước đây trang này đọc store trực tiếp
  // mà store chưa được nạp (chỉ trang Lịch mới gọi setSeed) nên hồ sơ luôn
  // báo 0 buổi học.
  const { sessions } = useScheduleSessions()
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
  const [prevOpenId, setPrevOpenId] = useState(null)
  if (openClientId && openClientId !== prevOpenId) {
    setPrevOpenId(openClientId)
    setSelectedId(openClientId)
    clearDossier()
  }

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

  const selected = clients.find((c) => c.id === selectedId) || null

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
                // Mức độ chuẩn hoá, đối chiếu với điểm PHQ-9 — dùng 1 biến cho
                // viền đỏ, màu điểm, badge và bộ lọc để không lệch nhau.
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
                    setSelectedId(c.id)
                  }
                }
                const handleKeyDown = (e) => {
                  // Ignore keys bubbling from the nested chat button.
                  if (e.target !== e.currentTarget) return
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    setSelectedId(c.id)
                  }
                }
                return (
                  <EditorialRow key={c.id} interactive>
                    <div
                      role="button"
                      tabIndex={0}
                      aria-label={`Mở hồ sơ ${clientDisplayName(c)}`}
                      onClick={() => setSelectedId(c.id)}
                      onKeyDown={handleKeyDown}
                      className="flex items-center gap-4 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
                    >
                      {/* PHQ-9 is the protagonist of each row: big, severity-coloured. */}
                      <div className="relative w-12 shrink-0 text-center">
                        <div
                          className="text-2xl font-semibold leading-none tracking-[-0.02em] tabular-nums"
                          style={{ color: severityColor(sev) }}
                        >
                          {c.phq9Score ?? '—'}
                        </div>
                        <div className="mt-1 text-[11px] font-medium text-slate-500">PHQ-9</div>
                        {needsAttention && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-1 h-2 w-2 rounded-full bg-rose-500"
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[15px] font-medium text-slate-900">
                          {clientDisplayName(c)}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span>{severityLabel(sev)}</span>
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

      <ClientDossierDrawer
        open={!!selected}
        client={selected}
        onClose={() => setSelectedId(null)}
        sessions={sessions}
        assignments={quizData?.assignments || []}
        curricula={curriculaData?.curricula || []}
      />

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
                <div className="w-12 shrink-0 text-center">
                  <div
                    className="text-2xl font-semibold leading-none tracking-[-0.02em] tabular-nums"
                    style={{ color: severityColor(sev) }}
                  >
                    {c.phq9Score ?? '—'}
                  </div>
                  <div className="mt-1 text-[11px] font-medium text-slate-500">PHQ-9</div>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[15px] font-medium text-slate-900">
                    {clientDisplayName(c)}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                    <span>{severityLabel(sev)}</span>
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
