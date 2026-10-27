import { Award, MessageCircle, UserCheck, UserMinus, UserPlus } from 'lucide-react'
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
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useMyClients } from '@/features/quiz/data/useQuizzes'
import { useActiveThreadStore } from '@/stores/activeThreadStore'
import { cn } from '@/lib/utils'
import { SEVERITY, SEVERITY_RANK, clientSeverity } from '@/shared/constants/severity'

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'attention', label: 'Cần lưu ý' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'inactive', label: 'Tạm dừng' },
]

const TABS = [
  { id: 'mine', label: 'Tất cả' },
  { id: 'unassigned', label: 'Bệnh nhân chờ' },
]

/**
 * @file SupervisorClientsPage — editorial redesign (Phase 5B).
 *
 * Phase 5A scope (ADR-001 §4.3):
 *  - Xem tất cả client (không bị giới hạn như therapist).
 *  - Tabs: "Tất cả" | "Bệnh nhân chờ" (unassigned).
 *  - Hành động trên mỗi client: "Chuyển counselor" (reassign) hoặc
 *    "Gỡ counselor" (unassign).
 *  - Mọi hành động ghi audit log + cancel peer pending cùng client.
 *
 * Thay đổi:
 *  - cbt-section-heading → EditorialHero.
 *  - Tab rounded-t-md border-b-2 → EditorialTabBar underline.
 *  - Filter rounded-full bg-eduwell pill → underline inline-link.
 *  - Card interactive row → EditorialRowList divide-y + EditorialRow.
 *  - Badge severity → tab-aligned severity dot + caption.
 *  - Bỏ cbt-avatar-ring bg-eduwell → severity color ring (như Therapist).
 *
 * Lưu ý: Therapist KHÔNG vào được trang này — RoleGuard ở router chỉ cho
 * supervisor/admin. Therapist claim/reassign dùng TherapistClientsPage.
 */
export function SupervisorClientsPage() {
  const [tab, setTab] = useState('mine')
  const [filter, setFilter] = useState('all')
  const [actionTarget, setActionTarget] = useState(null)
  const [actionMode, setActionMode] = useState(null)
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
  // §6.3 — danh sách counselor thật để populate dropdown trong modal reassign.
  const { data: counselorsData } = useCounselors()

  const clients = useMemo(() => {
    const list = (clientsData || []).map((c) => ({ ...c }))
    return list.sort(
      (a, b) => (SEVERITY_RANK[clientSeverity(a)] ?? 9) - (SEVERITY_RANK[clientSeverity(b)] ?? 9),
    )
  }, [clientsData])

  const unassigned = useMemo(
    () =>
      (unassignedData || [])
        .slice()
        .sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [unassignedData],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return clients
    // "Cần lưu ý" = mức độ TỪ TRUNG BÌNH trở lên.
    //
    // So sánh bằng RANK thay vì so sánh chuỗi: `clientSeverity()` trả severity
    // dạng GẠCH DƯỚI (`moderately_severe`) — đó là chuẩn canonical trong
    // `shared/constants/severity.js`. So sánh với chuỗi gạch ngang
    // (`moderately-severe`) luôn false → bệnh nhân mức TB nặng rớt khỏi filter,
    // giám sát viên không thấy bệnh nhân cần lưu ý.
    if (filter === 'attention') {
      const maxRank = SEVERITY_RANK[SEVERITY.MODERATE]
      return clients.filter((c) => {
        const rank = SEVERITY_RANK[clientSeverity(c)]
        return rank !== undefined && rank <= maxRank
      })
    }
    return clients.filter((c) => c.status === filter)
  }, [clients, filter])

  const openReassign = (client) => {
    setActionTarget(client)
    setActionMode('reassign')
  }
  const openUnassign = (client) => {
    setActionTarget(client)
    setActionMode('unassign')
  }
  const closeAction = () => {
    setActionTarget(null)
    setActionMode(null)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow="Một."
        title="Phân công"
        em="counselor"
        description="Xem tất cả bệnh nhân, chuyển counselor hoặc gỡ counselor. Mọi hành động đều ghi audit log và huỷ các yêu cầu kết nối đang chờ."
      />

      {/* Tabs */}
      <EditorialTabBar
        tabs={TABS.map((t) => ({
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

      {/* Body */}
      {tab === 'mine' ? (
        isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy danh sách bệnh nhân." />
        ) : visible.length === 0 ? (
          <EditorialEmpty eyebrow="Trống." message="Không có bệnh nhân nào khớp bộ lọc." />
        ) : (
          <EditorialSection title="Danh sách" animationDelay={120} className="border-b-0">
            {/* Khung cuộn cố định: chiều cao section không phình theo số
                bệnh nhân — danh sách tự cuộn trong 1 khung (ListView). */}
            <EditorialRowList
              stagger={140}
              increment={50}
              scroll="Danh sách"
              onLoadMore={fetchNextClients}
              hasMore={hasNextClients}
              isLoadingMore={isFetchingNextClients}
            >
              {visible.map((c) => (
                <ClientRow
                  key={c.id}
                  client={c}
                  onReassign={openReassign}
                  onUnassign={openUnassign}
                />
              ))}
            </EditorialRowList>
          </EditorialSection>
        )
      ) : (
        /* Tab Bệnh nhân chờ */
        <UnassignedList
          clients={unassigned}
          isLoading={isLoadingUnassigned}
          onReassign={openReassign}
          onLoadMore={fetchNextUnassigned}
          hasMore={hasNextUnassigned}
          isLoadingMore={isFetchingNextUnassigned}
        />
      )}

      <AssignCounselorModal
        open={!!actionTarget && (actionMode === 'reassign' || actionMode === 'unassign')}
        onClose={closeAction}
        client={actionTarget}
        mode={actionMode}
        // §6.3 — populate dropdown từ GET /counselors (production data).
        availableCounselors={counselorsData?.counselors ?? []}
        currentCounselor={
          actionTarget?.assignedCounselorId
            ? {
                id: actionTarget.assignedCounselorId,
                fullName:
                  counselorsData?.counselors?.find((c) => c.id === actionTarget.assignedCounselorId)
                    ?.fullName ?? actionTarget.assignedCounselorId,
              }
            : null
        }
      />
    </div>
  )
}

function ClientRow({ client, onReassign, onUnassign }) {
  const navigate = useNavigate()
  const sev = clientSeverity(client)
  return (
    <EditorialRow>
      <div className="flex items-center gap-4">
        {/* Avatar theo severity color (đồng bộ TherapistClientsPage) */}
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white"
          style={{ backgroundColor: severityColor(sev) }}
        >
          {client.fullName?.charAt(0)}
        </div>

        {/* Name + meta */}
        <div className="min-w-0 flex-1">
          <div
            className="truncate text-[16px] font-medium text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {client.fullName}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-500">
            {client.assignedCounselorId ? (
              <span>
                Counselor: <strong>{client.assignedCounselorId}</strong>
              </span>
            ) : (
              <span className="text-amber-600">Chưa có counselor</span>
            )}
            <span className="inline-flex items-center gap-1">
              <Award className="h-3 w-3" />
              PHQ-9
              <span className="font-medium tabular-nums" style={{ color: severityColor(sev) }}>
                {client.phq9Score ?? '—'}/27
              </span>
            </span>
          </div>
        </div>

        {/* Severity label */}
        <div className="hidden text-right text-[11px] uppercase tracking-[0.16em] text-slate-500 sm:block">
          {severityLabel(sev)}
        </div>

        {/* CTA inline-links */}
        <div className="flex shrink-0 items-center gap-4">
          <SupervisorClientChatButton client={client} navigate={navigate} />
          {client.assignedCounselorId ? (
            <>
              <button
                type="button"
                onClick={() => onReassign(client)}
                className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Chuyển
              </button>
              <button
                type="button"
                onClick={() => onUnassign(client)}
                className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
              >
                <UserMinus className="h-3.5 w-3.5" />
                Gỡ
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onReassign(client)}
              className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              <UserPlus className="h-3.5 w-3.5" />
              Gán
            </button>
          )}
        </div>
      </div>
    </EditorialRow>
  )
}

function SupervisorClientChatButton({ client, navigate }) {
  const setActiveThread = useActiveThreadStore((s) => s.setActiveThread)
  const createThread = useCreateSupervisionThread()
  const [error, setError] = useState('')

  const handleOpen = async () => {
    setError('')
    try {
      const thread = await createThread.mutateAsync({ clientId: client.id })
      setActiveThread({
        threadId: thread.id,
        clientId: thread.clientId,
        clientAlias: thread.clientAlias,
      })
      navigate('/supervisor/chat')
    } catch (err) {
      setError(err?.message || 'Không mở được cuộc trò chuyện')
    }
  }

  return (
    <span className="relative">
      <button
        type="button"
        onClick={handleOpen}
        disabled={createThread.isPending}
        aria-label={`Nhắn tin với ${client.fullName}`}
        title="Chủ động nhắn tin"
        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-sky-700 hover:bg-sky-50 disabled:opacity-50"
      >
        <MessageCircle className="h-4 w-4" />
      </button>
      {error && (
        <span
          role="alert"
          className="absolute right-0 top-full z-10 w-56 bg-white p-2 text-xs text-rose-700 shadow-lg"
        >
          {error}
        </span>
      )}
    </span>
  )
}

function UnassignedList({ clients, isLoading, onReassign, onLoadMore, hasMore, isLoadingMore }) {
  if (isLoading) {
    return <EditorialEmpty eyebrow="Tải..." message="Đang tìm bệnh nhân chờ." />
  }
  if (clients.length === 0) {
    return (
      <EditorialEmpty
        eyebrow="Trống."
        message="Không có bệnh nhân chờ — mọi bệnh nhân đều đã được gán counselor."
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
        {clients.map((c) => (
          <ClientRow key={c.id} client={c} onReassign={onReassign} onUnassign={() => {}} />
        ))}
      </EditorialRowList>
    </EditorialSection>
  )
}
