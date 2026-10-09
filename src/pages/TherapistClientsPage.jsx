import { useMemo, useState } from 'react'
import { Award, Briefcase, ChevronRight, Filter, MessageCircle, UserPlus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import { Badge, Button, Card, CardContent, SectionHeading } from '@/components/ui'
import { ClientDossierDrawer } from '@/features/clients/ui/ClientDossierDrawer'
import { AssignCounselorModal } from '@/features/clients/ui/AssignCounselorModal'
import { useClaimClient, useUnassignedClients } from '@/features/clients/data/useClaimClient'
import { useCurricula } from '@/features/curricula/data/useCurricula'
import { useChatThreads } from '@/features/chat/data/useChatSocket'
import { useMyClients, useQuizzes } from '@/features/quiz/data/useQuizzes'
import { useScheduleSessions } from '@/features/schedule/data/useSchedule'
import { SEVERITY_RANK, clientSeverity, needsSafetyWatch } from '@/shared/constants/severity'
import { cn } from '@/lib/utils'
import { severityColor, severityLabel } from '@/core/format'
import { getCurrentUser } from '@/stores/authStore'

/**
 * @file TherapistClientsPage — danh sách bệnh nhân của tham vấn viên.
 *
 * BUG ĐÃ SỬA:
 * 1. Trang trước dùng mảng `CLIENTS` hardcode 4 người tên giả, không liên quan
 *    tới dữ liệu thật — nay đọc `useMyClients()` (lọc theo `assignedCounselorId`).
 * 2. Mỗi `<Card interactive>` không có `onClick` nên bấm không có phản hồi gì.
 *    Nay mỗi dòng là 1 nút, bấm → `ClientDossierDrawer`.
 * 3. Route `/therapist/clients/:id` trỏ về chính trang này nên cũng rỗng — đã bỏ
 *    route đó; dùng Drawer giữ được ngữ cảnh danh sách.
 * 4. Mức độ đọc thẳng từ `client.severity` trong JSON (gạch ngang) trong khi
 *    bảng xếp hạng dùng gạch dưới → mọi ca nặng rơi về hạng 9, danh sách
 *    không bao giờ được sắp và bộ lọc "Cần lưu ý" luôn rỗng. Nay dùng
 *    `clientSeverity()` / `needsSafetyWatch()` từ `shared/constants/severity.js`.
 * 5. Trang đọc `useScheduleStore.sessions` khi store chưa được nạp seed
 *    (chỉ trang Lịch mới gọi `setSeed`) → hồ sơ báo 0 buổi học. Nay dùng
 *    `useScheduleSessions()` tự nạp seed.
 */

const FILTERS = [
  { id: 'all', label: 'Tất cả' },
  { id: 'attention', label: 'Cần lưu ý' },
  { id: 'active', label: 'Đang hoạt động' },
  { id: 'inactive', label: 'Tạm dừng' },
]

const TABS = [
  { id: 'mine', label: 'Của tôi' },
  { id: 'unassigned', label: 'Bệnh nhân chờ' },
]

export function TherapistClientsPage() {
  const [tab, setTab] = useState('mine')
  const [selectedId, setSelectedId] = useState(null)
  const [filter, setFilter] = useState('all')
  const [claimTarget, setClaimTarget] = useState(null)
  const navigate = useNavigate()
  const { data: clientsData, isLoading } = useMyClients()
  const { data: unassignedData, isLoading: isLoadingUnassigned } = useUnassignedClients()
  const claimMutation = useClaimClient()
  const { data: quizData } = useQuizzes()
  const { data: curriculaData } = useCurricula()
  // Hook này tự nạp seed vào store — trước đây trang này đọc store trực tiếp
  // mà store chưa được nạp (chỉ trang Lịch mới gọi setSeed) nên hồ sơ luôn
  // báo 0 buổi học.
  const { sessions } = useScheduleSessions()
  // Map clientId → threadId để hiển thị nút "Mở chat" ngay trong danh sách.
  const { data: chatData } = useChatThreads()

  const user = getCurrentUser()
  const canClaim = user?.role === 'therapist' || user?.role === 'supervisor' || user?.role === 'admin'

  const clients = useMemo(() => {
    const list = (clientsData?.clients || []).map((c) => ({ ...c }))
    // Sắp theo mức độ nặng trước: tham vấn viên cần thấy ca nặng nhất lên đầu.
    return list.sort(
      (a, b) =>
        (SEVERITY_RANK[clientSeverity(a)] ?? 9) - (SEVERITY_RANK[clientSeverity(b)] ?? 9),
    )
  }, [clientsData])

  // Map clientId → threadId (chat 1-1 giữa counselor & client).
  const threadByClientId = useMemo(() => {
    const map = new Map()
    for (const t of chatData?.threads || []) map.set(t.clientId, t)
    return map
  }, [chatData])

  const unassigned = useMemo(
    () => (unassignedData?.clients || []).slice().sort((a, b) => (a.fullName || '').localeCompare(b.fullName || '')),
    [unassignedData],
  )

  const visible = useMemo(() => {
    if (filter === 'all') return clients
    if (filter === 'attention') return clients.filter(needsSafetyWatch)
    return clients.filter((c) => c.status === filter)
  }, [clients, filter])

  const selected = clients.find((c) => c.id === selectedId) || null

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Theo dõi</h6>
        <h4>Khách hàng <em>của tôi</em></h4>
        <p>
          Bấm vào 1 khách hàng để xem hồ sơ, buổi học, bài tập đã giao và các cảnh
          báo cần lưu ý.
        </p>
      </div>

      {/* Tab: Của tôi | Bệnh nhân chờ */}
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
          {/* Bộ lọc */}
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-[var(--color-muted)]" aria-hidden="true" />
            {FILTERS.map((f) => {
              return (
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
              )
            })}
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="cbt-skeleton h-24 rounded-2xl" />
              ))}
            </div>
          ) : visible.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center">
                <h3 className="text-base font-bold">
                  {clients.length === 0 ? 'Chưa có khách hàng nào' : 'Không có khách hàng khớp bộ lọc'}
                </h3>
                <p className="mt-1 text-sm text-[var(--color-muted)]">
                  {clients.length === 0
                    ? 'Các bệnh nhân sẽ xuất hiện ở đây khi quản trị viên phân công cho bạn.'
                    : 'Thử đổi sang bộ lọc khác.'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="cbt-stagger space-y-3">
              {visible.map((c) => {
                // Mức độ chuẩn hoá, đối chiếu với điểm PHQ-9 — dùng 1 biến cho
                // viền đỏ, màu điểm, badge và bộ lọc để không lệch nhau.
                const sev = clientSeverity(c)
                const needsAttention = needsSafetyWatch(c)
                const thread = threadByClientId.get(c.id)
                const handleOpenChat = (e) => {
                  e.stopPropagation()
                  if (thread) {
                    navigate(`/therapist/chat/${thread.id}`)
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
                  <div
                    key={c.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(c.id)}
                    onKeyDown={handleKeyDown}
                    className="block w-full cursor-pointer rounded-2xl text-left transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                  >
                    <Card
                      interactive
                      className={cn('group', needsAttention && 'border-l-4 border-l-red-400')}
                    >
                      <CardContent className="flex items-center gap-4 p-4">
                        <div className="cbt-avatar-ring h-12 w-12 shrink-0">
                          <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
                            {c.fullName?.charAt(0)}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate font-bold">{c.fullName}</h3>
                          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                            <span className="flex items-center gap-1">
                              <Briefcase className="h-3 w-3" />
                              {c.totalSessions ?? 0} buổi
                              {c.lastSessionAt ? ` · ${c.lastSessionAt.slice(0, 10)}` : ''}
                            </span>
                            <span className="flex items-center gap-1">
                              <Award className="h-3 w-3" /> PHQ-9:{' '}
                              <span className="font-bold" style={{ color: severityColor(sev) }}>
                                {c.phq9Score ?? '—'}/27
                              </span>
                            </span>
                            {c.status && c.status !== 'active' && (
                              <Badge variant="warning" className="text-[10px]">
                                {c.status}
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Badge variant={severityVariant(sev)}>{severityLabel(sev)}</Badge>
                          {/* CTA chính: Mở chat với bệnh nhân (1 bác sĩ — nhiều
                              bệnh nhân, mỗi bệnh nhân 1 thread). */}
                          {thread ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="brand"
                              onClick={handleOpenChat}
                              data-testid="open-chat-button"
                              className="gap-1.5"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Mở chat
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={handleOpenChat}
                              data-testid="open-chat-button"
                              className="gap-1.5"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              Tạo chat
                            </Button>
                          )}
                          {/* Affordance rõ ràng: đây là hành động điều hướng, không
                              phải chỉ "hover đổi màu". */}
                          <ChevronRight
                            className="h-5 w-5 text-[var(--color-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-brand-600"
                            aria-hidden="true"
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        /* Tab Bệnh nhân chờ (Phase 5A) */
        <UnassignedTab
          clients={unassigned}
          isLoading={isLoadingUnassigned}
          canClaim={canClaim}
          onClaim={(c) => setClaimTarget(c)}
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
 * Tab con — danh sách bệnh nhân CHƯA có counselor. Hiển thị nút "Nhận" cho
 * therapist+; supervisor/admin dùng modal reassign riêng.
 */
function UnassignedTab({ clients, isLoading, canClaim, onClaim }) {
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
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            Khi một bệnh nhân bị gỡ counselor hoặc bệnh nhân mới đăng ký mà chưa
            được phân công, họ sẽ xuất hiện ở đây.
          </p>
        </CardContent>
      </Card>
    )
  }
  return (
    <div className="cbt-stagger space-y-3">
      {clients.map((c) => {
        const sev = clientSeverity(c)
        return (
          <Card key={c.id}>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="cbt-avatar-ring h-12 w-12 shrink-0">
                <div className="flex h-full w-full items-center justify-center rounded-full bg-eduwell text-base font-bold text-white">
                  {c.fullName?.charAt(0)}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-bold">{c.fullName}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--color-muted)]">
                  {c.anonCode && <span>Mã ẩn danh: {c.anonCode}</span>}
                  <span className="flex items-center gap-1">
                    <Award className="h-3 w-3" /> PHQ-9:{' '}
                    <span className="font-bold" style={{ color: severityColor(sev) }}>
                      {c.phq9Score ?? '—'}/27
                    </span>
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {canClaim && (
                  <Button
                    type="button"
                    variant="brand"
                    onClick={() => onClaim(c)}
                    className="gap-1.5"
                  >
                    <UserPlus className="h-4 w-4" />
                    Nhận
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

function severityVariant(sev) {
  if (sev === 'none' || sev === 'mild') return 'success'
  if (sev === 'moderate') return 'warning'
  return 'high'
}
