import {
  MessageCircle,
  ShieldAlert,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  Button,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Popover,
  PopoverAnchor,
  PopoverContent,
  Skeleton,
} from '@/components/ui'
import { severityColor, severityLabel } from '@/core/format'
import { clientDisplayName } from '@/core/format/displayIdentity'
import { useCreateSupervisionThread } from '@/features/chat/data/useChatSocket'
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useMyClients } from '@/features/clients/data/useMyClients'
import {
  SEVERITY,
  SEVERITY_RANK,
  clientSeverity,
  needsSafetyWatch,
} from '@/shared/constants/severity'
import { useActiveThreadStore } from '@/stores/activeThreadStore'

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
 * Nhân vật chính: bệnh nhân cần theo dõi an toàn (vừa-nặng trở lên) và bệnh
 * nhân chưa có counselor. Danh sách luôn xếp mức nặng nhất lên đầu; hàng
 * tile phía trên cho biết ngay có bao nhiêu người cần chú ý.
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

  const safetyWatchCount = clients.filter(needsSafetyWatch).length

  return (
    <div className="mx-auto w-full max-w-4xl space-y-10 py-6 sm:py-8">
      <EditorialHero
        className="max-w-none"
        title="Phân công"
        em="counselor"
        description="Chuyển hoặc gỡ counselor cho bệnh nhân. Mọi thao tác đều ghi audit log và huỷ yêu cầu kết nối đang chờ."
      />

      <div
        className="ed-rise grid grid-cols-2 gap-4 sm:grid-cols-3"
        style={{ animationDelay: '80ms' }}
      >
        <EditorialStat
          icon={ShieldAlert}
          caption="Theo dõi an toàn"
          value={isLoading ? null : safetyWatchCount}
          severity={safetyWatchCount > 0 ? 'severe' : null}
          hint="PHQ-9 từ vừa-nặng trở lên"
        />
        <EditorialStat
          icon={UserX}
          caption="Chưa có counselor"
          value={isLoadingUnassigned ? null : unassigned.length}
        />
        <EditorialStat
          icon={Users}
          caption="Tổng bệnh nhân"
          value={isLoading ? null : clients.length}
          className="col-span-2 sm:col-span-1"
        />
      </div>

      <div className="space-y-3">
        <EditorialTabBar
          tabs={TABS.map((t) => ({
            id: t.id,
            label: `${t.label} (${t.id === 'mine' ? clients.length : unassigned.length})`,
          }))}
          active={tab}
          onChange={setTab}
        />
        {tab === 'mine' && (
          <EditorialTabBar
            tabs={FILTERS.map((f) => ({
              id: f.id,
              label: f.id === 'all' ? `${f.label} (${clients.length})` : f.label,
            }))}
            active={filter}
            onChange={setFilter}
          />
        )}
      </div>

      {/* Body */}
      {tab === 'mine' ? (
        isLoading ? (
          <ListSkeleton />
        ) : visible.length === 0 ? (
          <EditorialEmpty
            icon={Users}
            eyebrow="Không có kết quả"
            message="Không có bệnh nhân nào khớp bộ lọc."
          />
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
  // Biệt danh ưu tiên hơn tên pháp lý — cùng quy tắc với TherapistClientsPage.
  // `displayName` = `Biệt danh (@mã)` để phân biệt được hai người trùng biệt danh.
  const displayName = clientDisplayName(client)
  return (
    <EditorialRow>
      <div className="relative flex items-center gap-4">
        {/* Avatar theo severity color (đồng bộ TherapistClientsPage) */}
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[15px] font-medium text-white"
          style={{ backgroundColor: severityColor(sev) }}
        >
          {displayName?.charAt(0)}
        </div>

        {/* Name + meta */}
        <div className="min-w-0 flex-1">
          <Link
            to={`/supervisor/clients/${encodeURIComponent(client.id)}`}
            className="truncate rounded text-left text-[15px] font-semibold text-slate-900 after:absolute after:inset-0 after:content-[''] hover:text-brand-700 focus-visible:outline-none focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-brand-600"
          >
            {displayName}
          </Link>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            {client.assignedCounselorId ? (
              <span className="truncate">
                Counselor:{' '}
                <span className="font-medium text-slate-700">{client.assignedCounselorId}</span>
              </span>
            ) : (
              <span className="font-medium text-amber-700">Chưa có counselor</span>
            )}
            <span className="inline-flex items-center gap-1">
              PHQ-9
              <span className="font-medium tabular-nums" style={{ color: severityColor(sev) }}>
                {client.phq9Score ?? '—'}/27
              </span>
            </span>
          </div>
        </div>

        <div className="hidden text-right text-xs font-medium text-slate-500 sm:block">
          {severityLabel(sev)}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-1.5">
          <SupervisorClientChatButton client={client} navigate={navigate} />
          {client.assignedCounselorId ? (
            <>
              <Button variant="tinted" size="sm" onClick={() => onReassign(client)}>
                <UserCheck aria-hidden="true" />
                Chuyển
              </Button>
              <Button variant="destructive-tinted" size="sm" onClick={() => onUnassign(client)}>
                <UserMinus aria-hidden="true" />
                Gỡ
              </Button>
            </>
          ) : (
            <Button variant="tinted" size="sm" onClick={() => onReassign(client)}>
              <UserPlus aria-hidden="true" />
              Gán
            </Button>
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
  // Nhãn trợ năng cũng phải dùng biệt danh — không đọc tên pháp lý cho client.
  const displayName = clientDisplayName(client)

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

  // The row list is wrapped in `cbt-surface overflow-hidden` (rounded inset
  // group), so an absolutely positioned error gets clipped. Radix Popover
  // portals the message to <body>, which escapes every overflow ancestor.
  return (
    <Popover open={Boolean(error)} onOpenChange={(open) => !open && setError('')}>
      <PopoverAnchor asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleOpen}
          disabled={createThread.isPending}
          aria-label={`Nhắn tin với ${displayName}`}
          title="Chủ động nhắn tin"
          className="rounded-full text-brand-700 hover:bg-brand-600/10"
        >
          <MessageCircle aria-hidden="true" />
        </Button>
      </PopoverAnchor>
      <PopoverContent
        role="alert"
        align="end"
        className="w-64 text-xs text-rose-700"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        {error}
      </PopoverContent>
    </Popover>
  )
}

function ListSkeleton() {
  return (
    <div
      className="cbt-surface divide-y divide-slate-900/[0.06]"
      aria-busy="true"
      aria-label="Đang tải bệnh nhân"
    >
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-3.5">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
        </div>
      ))}
    </div>
  )
}

function UnassignedList({ clients, isLoading, onReassign, onLoadMore, hasMore, isLoadingMore }) {
  if (isLoading) return <ListSkeleton />
  if (clients.length === 0) {
    return (
      <EditorialEmpty
        icon={UserCheck}
        eyebrow="Đã phân công hết"
        message="Mọi bệnh nhân đều đã được gán counselor."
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
