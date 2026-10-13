/**
 * SupervisorClientsPage — quản lý phân công counselor cho mọi client.
 *
 * Phase 5A scope (ADR-001 §4.3):
 *  - Xem tất cả client (không bị giới hạn như therapist).
 *  - Tabs: "Tất cả" | "Bệnh nhân chờ" (unassigned).
 *  - Hành động trên mỗi client: "Chuyển counselor" (reassign) hoặc
 *    "Gỡ counselor" (unassign).
 *  - Mọi hành động ghi audit log + cancel peer pending cùng client.
 *
 * Lưu ý: Therapist KHÔNG vào được trang này — RoleGuard ở router chỉ cho
 * supervisor/admin. Therapist claim/reassign dùng TherapistClientsPage.
 *
 * @file pages/SupervisorClientsPage.jsx
 */

import { useMemo, useState } from 'react'
import { Award, ChevronRight, Filter, UserCheck, UserMinus, UserPlus } from 'lucide-react'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { useCounselors } from '@/features/counselors/data/useCounselors'
import { useMyClients } from '@/features/quiz/data/useQuizzes'
import { SEVERITY_RANK, clientSeverity } from '@/shared/constants/severity'
import { cn } from '@/lib/utils'
import { severityColor, severityLabel } from '@/core/format'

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

export function SupervisorClientsPage() {
  const [tab, setTab] = useState('mine')
  const [filter, setFilter] = useState('all')
  const [actionTarget, setActionTarget] = useState(null)
  const [actionMode, setActionMode] = useState(null)
  const { data: clientsData, isLoading } = useMyClients()
  const { data: unassignedData, isLoading: isLoadingUnassigned } = useUnassignedClients()
  // §6.3 — danh sách counselor thật để populate dropdown trong modal reassign.
  const { data: counselorsData } = useCounselors()

  const clients = useMemo(() => {
    const list = (clientsData?.clients || []).map((c) => ({ ...c }))
    return list.sort(
      (a, b) =>
        (SEVERITY_RANK[clientSeverity(a)] ?? 9) - (SEVERITY_RANK[clientSeverity(b)] ?? 9),
    )
  }, [clientsData])

  const unassigned = useMemo(
    () => (unassignedData?.clients || []).slice().sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [unassignedData],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return clients
    if (filter === 'attention') return clients.filter((c) => ['moderate', 'moderately-severe', 'severe'].includes(clientSeverity(c)))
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
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Quản lý</h6>
        <h4>Phân công <em>counselor</em></h4>
        <p>
          Xem tất cả bệnh nhân, chuyển counselor hoặc gỡ counselor. Mọi hành
          động đều ghi audit log và huỷ các yêu cầu kết nối đang chờ.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--color-border)]">
        {TABS.map((t) => {
          const count = t.id === 'mine' ? clients.length : unassigned.length
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-pressed={tab === t.id}
              className={cn(
                'rounded-t-md border-b-2 px-4 py-2 text-sm font-medium transition',
                tab === t.id
                  ? 'border-brand-500 text-brand-700'
                  : 'border-transparent text-[var(--color-muted)] hover:text-brand-600',
              )}
            >
              {t.label}
              {count > 0 && <span className="ml-1.5 text-xs opacity-80">({count})</span>}
            </button>
          )
        })}
      </div>

      {tab === 'mine' ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-[var(--color-muted)]" aria-hidden="true" />
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition',
                  filter === f.id
                    ? 'border-brand-500 bg-eduwell text-white'
                    : 'border-[var(--color-border)] bg-white text-[var(--color-muted)] hover:border-brand-300 hover:text-brand-700',
                )}
              >
                {f.label}
                {f.id === 'all' && <span className="ml-1 opacity-80">({clients.length})</span>}
              </button>
            ))}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="cbt-skeleton h-20 rounded-2xl" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center">
                <h3 className="text-base font-bold">Không có bệnh nhân khớp bộ lọc</h3>
              </CardContent>
            </Card>
          ) : (
            <div className="cbt-stagger space-y-3">
              {visible.map((c) => (
                <ClientRow
                  key={c.id}
                  client={c}
                  onReassign={openReassign}
                  onUnassign={openUnassign}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        /* Tab Bệnh nhân chờ */
        <UnassignedList clients={unassigned} isLoading={isLoadingUnassigned} onReassign={openReassign} />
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
                  counselorsData?.counselors?.find(
                    (c) => c.id === actionTarget.assignedCounselorId,
                  )?.fullName ?? actionTarget.assignedCounselorId,
              }
            : null
        }
      />
    </div>
  )
}

function ClientRow({ client, onReassign, onUnassign }) {
  const sev = clientSeverity(client)
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-4">
        <div className="cbt-avatar-ring h-12 w-12 shrink-0">
          <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
            {client.fullName?.charAt(0)}
          </div>
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-bold">{client.fullName}</h3>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
            {client.assignedCounselorId ? (
              <span>
                Counselor: <strong>{client.assignedCounselorId}</strong>
              </span>
            ) : (
              <span className="text-amber-600">Chưa có counselor</span>
            )}
            <span className="flex items-center gap-1">
              <Award className="h-3 w-3" /> PHQ-9:{' '}
              <span className="font-bold" style={{ color: severityColor(sev) }}>
                {client.phq9Score ?? '—'}/27
              </span>
            </span>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
          <Badge variant={severityVariant(sev)}>{severityLabel(sev)}</Badge>
          {client.assignedCounselorId ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => onReassign(client)}
                className="gap-1.5"
              >
                <UserCheck className="h-4 w-4" /> Chuyển
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => onUnassign(client)}
                className="gap-1.5"
              >
                <UserMinus className="h-4 w-4" /> Gỡ
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="brand"
              onClick={() => onReassign(client)}
              className="gap-1.5"
            >
              <UserPlus className="h-4 w-4" /> Gán
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function UnassignedList({ clients, isLoading, onReassign }) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="cbt-skeleton h-20 rounded-2xl" />
        ))}
      </div>
    )
  }
  if (clients.length === 0) {
    return (
      <Card>
        <CardContent className="p-10 text-center">
          <h3 className="text-base font-bold">Không có bệnh nhân chờ</h3>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="cbt-stagger space-y-3">
      {clients.map((c) => (
        <ClientRow key={c.id} client={c} onReassign={onReassign} onUnassign={() => {}} />
      ))}
    </div>
  )
}

function severityVariant(sev) {
  if (sev === 'none' || sev === 'mild') return 'success'
  if (sev === 'moderate') return 'warning'
  return 'high'
}
