import { Award, Briefcase, MessageCircle, ShieldCheck, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialTabBar,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { ClientDossierDrawer } from '@/features/clients/ui/ClientDossierDrawer'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useMyClients, useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { cn } from '@/lib/utils'
import { SEVERITY_RANK, clientSeverity, needsSafetyWatch } from '@/shared/constants/severity'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { getCurrentUser } from '@/stores/authStore'
import { useDossierStore } from '@/stores/dossierStore'

/**
 * @file TherapistClientsPage — editorial redesign (Phase 2b).
 *
 * Thay đổi so với version cũ:
 *  - Hero `bg-eduwell` → EditorialHero serif 44px + em.
 *  - Tab `rounded-t-md border-b-2` → EditorialTabBar underline.
 *  - Filter `rounded-full bg-eduwell` pill → underline inline-link.
 *  - `<Card interactive>` row → EditorialRowList divide-y + EditorialRow.
 *  - `<Button variant="brand">` cho "Mở chat" → inline-link underline.
 *  - Border đỏ trái `border-l-4 border-l-red-400` → severity dot inline.
 *  - Skeleton vẫn giữ nhưng editorial (hairline, không shadow).
 *
 * Logic nghiệp vụ GIỮ NGUYÊN:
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
      (a, b) =>
        (SEVERITY_RANK[clientSeverity(a)] ?? 9) - (SEVERITY_RANK[clientSeverity(b)] ?? 9),
    )
  }, [clientsData])

  // Map clientId → threadId (chat 1-1 giữa counselor & client).
  const threadByClientId = useMemo(() => {
    const map = new Map()
    for (const t of chatData || []) map.set(t.clientId, t)
    return map
  }, [chatData])

  const unassigned = useMemo(
    () => (unassignedData || []).slice().sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [unassignedData],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return clients
    if (filter === 'attention') return clients.filter(needsSafetyWatch)
    return clients.filter((c) => c.status === filter)
  }, [clients, filter])

  const selected = clients.find((c) => c.id === selectedId) || null

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      {/* Hero */}
      <EditorialHero
        eyebrow="Một."
        title="Khách hàng"
        em="của tôi"
        description="Bấm vào 1 khách hàng để xem hồ sơ, buổi học, bài tập đã giao và các cảnh báo cần lưu ý."
        cta={{ label: 'Hôm nay', href: '/therapist/dashboard' }}
      />

      {/* Tabs + filter */}
      <div className="space-y-4">
        <EditorialTabBar
          tabs={visibleTabs.map((t) => ({
            id: t.id,
            label: `${t.label} (${t.id === 'mine' ? clients.length : unassigned.length})`,
          }))}
          active={tab}
          onChange={setTab}
        />
        {tab === 'mine' && (
          <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[13px]">
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
              Lọc
            </span>
            {FILTERS.map((f) => {
              const selected = filter === f.id
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  aria-pressed={selected}
                  className={cn(
                    'relative -mb-px border-b-2 pb-1 transition',
                    selected
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-400 hover:text-slate-700',
                  )}
                >
                  {f.label}
                  {f.id === 'all' && (
                    <span className="ml-1.5 text-[11px] uppercase tracking-[0.14em] opacity-80">
                      ({clients.length})
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* Body */}
      {tab === 'mine' ? (
        isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách khách hàng." />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            eyebrow="Trống."
            message={
              clients.length === 0
                ? 'Các bệnh nhân sẽ xuất hiện ở đây khi quản trị viên phân công cho bạn.'
                : 'Thử đổi sang bộ lọc khác.'
            }
          />
        ) : (
          <EditorialSection
            title="Danh sách"
            animationDelay={120}
            className="border-b-0"
          >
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
                      onClick={() => setSelectedId(c.id)}
                      onKeyDown={handleKeyDown}
                      className="flex items-center gap-4 focus:outline-none"
                    >
                      {/* Avatar ring editorial */}
                      <div className="relative h-10 w-10 shrink-0">
                        <div
                          className="flex h-full w-full items-center justify-center rounded-full text-[15px] font-medium text-white"
                          style={{ backgroundColor: severityColor(sev) }}
                        >
                          {c.fullName?.charAt(0)}
                        </div>
                        {needsAttention && (
                          <span
                            aria-hidden="true"
                            className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-500"
                          />
                        )}
                      </div>

                      {/* Name + meta */}
                      <div className="min-w-0 flex-1">
                        <div
                          className="truncate text-[16px] font-medium text-slate-900"
                          style={{ fontFamily: 'var(--font-serif)' }}
                        >
                          {c.fullName}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Briefcase className="h-3 w-3" />
                            {c.totalSessions ?? 0} buổi
                            {c.lastSessionAt
                              ? ` · ${c.lastSessionAt.slice(0, 10)}`
                              : ''}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Award className="h-3 w-3" />
                            PHQ-9
                            <span
                              className="font-medium tabular-nums"
                              style={{ color: severityColor(sev) }}
                            >
                              {c.phq9Score ?? '—'}/27
                            </span>
                          </span>
                          {c.status && c.status !== 'active' && (
                            <span className="text-[11px] uppercase tracking-[0.14em] text-amber-600">
                              {c.status}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Severity label */}
                      <div className="hidden text-right text-[11px] uppercase tracking-[0.16em] text-slate-500 sm:block">
                        {severityLabel(sev)}
                      </div>

                      {/* CTA inline-link */}
                      <button
                        type="button"
                        onClick={handleOpenChat}
                        data-testid="open-chat-button"
                        className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        {thread ? 'Mở chat' : 'Tạo chat'}
                      </button>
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
    return (
      <EditorialEmpty eyebrow="Tải..." message="Đang tìm bệnh nhân chờ." />
    )
  }
  if (clients.length === 0) {
    return (
      <EditorialEmpty
        eyebrow="Trống."
        message="Khi một bệnh nhân bị gỡ counselor hoặc bệnh nhân mới đăng ký mà chưa được phân công, họ sẽ xuất hiện ở đây."
      />
    )
  }
  return (
    <EditorialSection title="Bệnh nhân chờ" animationDelay={120} className="border-b-0">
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
              <EditorialRow key={c.id} interactive>
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white"
                    style={{ backgroundColor: severityColor(sev) }}
                  >
                    {c.fullName?.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[16px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {c.fullName}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
                      {c.anonCode && <span>Mã: {c.anonCode}</span>}
                      <span className="inline-flex items-center gap-1">
                        <Award className="h-3 w-3" />
                        PHQ-9
                        <span
                          className="font-medium tabular-nums"
                          style={{ color: severityColor(sev) }}
                        >
                          {c.phq9Score ?? '—'}/27
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">
                    {severityLabel(sev)}
                  </div>
                  {/*
                    Phase D — bác sĩ KHÔNG tự nhận bệnh nhân. Việc gán bệnh
                    nhân là quyết định của giám sát viên (xem
                    `assertCounselorCannotSelfAccept` ở BE). Chỉ
                    supervisor/admin mới gán được.
                  */}
                  {canClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaim(c)}
                      className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Gán
                    </button>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 text-[12px] text-slate-500"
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
