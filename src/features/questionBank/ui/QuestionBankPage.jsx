import { BookMarked, Copy, Filter, Plus, Search, Send, Trash2, Undo2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import {
  Badge,
  Button,
  EditorialCallout,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  EditorialStat,
  EditorialTabBar,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import {
  useQuestionBankByScope,
  useSaveQuestion,
  useDeleteQuestion,
  useSetQuestionStatus,
  useCloneQuestionsToPersonal,
} from '@/features/questionBank/data/useQuestionBank'
import { SCOPE_GLOBAL, bankStats } from '@/features/questionBank/domain/questionBank'
import { ConfirmAction } from '@/features/questionBank/ui/ConfirmAction'
import { QuestionBankEditor } from '@/features/questionBank/ui/QuestionBankEditor'
import { getCurrentUser } from '@/data/mockAuth'
import {
  TOPIC_GROUPS,
  filterBankQuestions,
  inferTopic,
  questionPreview,
} from '@/features/quiz/domain/quizBankFilter'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
import { cn } from '@/lib/utils'

/**
 * @file QuestionBankPage — giao diện quản lý ngân hàng câu hỏi, dùng chung cho
 * admin và tham vấn viên (editorial redesign).
 *
 * Khác biệt giữa 2 role nằm hoàn toàn ở dữ liệu + quyền, không nhân bản giao
 * diện:
 *
 *   Admin      → thấy tab "Kho chung" (mặc định), thêm/sửa/xoá, đánh dấu xuất bản.
 *   Tham vấn viên → thấy tab "Kho của tôi" (mặc định) + "Kho chung" chỉ đọc,
 *                  có nút "Sao chép về kho của tôi" để tu biến câu của admin.
 *
 * Editorial redesign (follow-up Phase 4):
 *  - Hero cũ (cbt-section-heading) → EditorialHero serif 44px.
 *  - 3 StatCard box (icon bg-brand-50) → EditorialStat 3-up.
 *  - Tab "rounded-full bg-brand-600" pill → EditorialTabBar underline.
 *  - Card bg-blue-50 callout cho read-only note → EditorialCallout tone="slate".
 *  - <Card interactive> cho question row → EditorialRowList divide-y.
 *  - Button pill "Sao chép" / "Thêm" / "Sửa" / "Xoá" → inline-link underline.
 *  - ConfirmAction component giữ nguyên (modal pattern, out of scope).
 *  - QuestionBankEditor component giữ nguyên (form pattern, out of scope).
 *
 * @param {object} props
 * @param {string} props.userRole - 'admin' | 'therapist'.
 * @param {string} props.counselorId - id tham vấn viên (kho cá nhân thuộc về họ)
 */
export function QuestionBankPage({ userRole, counselorId }) {
  const isAdmin = userRole === 'admin'
  const { global, personal, all, isLoading } = useQuestionBankByScope()
  const saveQuestion = useSaveQuestion()
  const deleteQuestion = useDeleteQuestion()
  const setStatus = useSetQuestionStatus()
  const cloneToPersonal = useCloneQuestionsToPersonal()
  const push = useToastStore((s) => s.push)

  // Admin quản kho chung; tham vấn viên mặc định ở kho riêng để không lẫn.
  const [tab, setTab] = useState(isAdmin ? SCOPE_GLOBAL : 'personal')
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('all')
  const [type, setType] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [editing, setEditing] = useState(null)
  const [confirmingId, setConfirmingId] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null)

  const openConfirm = (id, action) => {
    setConfirmingId(id)
    setConfirmAction(action)
  }
  const closeConfirm = () => {
    setConfirmingId(null)
    setConfirmAction(null)
  }

  const source = tab === SCOPE_GLOBAL ? global : personal
  const filtered = useMemo(() => {
    const byText = filterBankQuestions(source, { search, topic, type })
    if (statusFilter === 'all') return byText
    return byText.filter((q) => q.status === statusFilter)
  }, [source, search, topic, type, statusFilter])
  // `global` + `personal` tu `useQuestionBankByScope` da filter archived
  // (xem hook do). Neu them caller nao khac cung tinh stats, nho loc
  // archived truoc khi goi `bankStats` — no la ham khong tu loc (xem JSDoc).
  const visibleAll = useMemo(() => [...global, ...personal], [global, personal])
  const stats = useMemo(() => bankStats(visibleAll), [visibleAll])
  const existingIds = useMemo(() => all.map((q) => q.id), [all])

  const scopeOfTab = tab === SCOPE_GLOBAL ? SCOPE_GLOBAL : 'personal'
  const canEditHere = isAdmin ? scopeOfTab === SCOPE_GLOBAL : scopeOfTab === 'personal'

  const handleSave = async (question) => {
    try {
      // `editing.mode` phan biet create vs edit: trong kho luu, id do server
      // sinh nen voi create, client KHONG gui id (neu gui se thanh PUT va BE
      // 404). Day la ly do 19/10/2026: POST bi FE dinh tuong la PUT.
      const isCreate = editing?.mode === 'create'
      await saveQuestion.mutateAsync({
        ...question,
        createdBy: question.createdBy || counselorId,
        _isCreate: isCreate,
      })
      push('success', 'Đã lưu câu hỏi vào kho.')
      setEditing(null)
    } catch (err) {
      push('error', err.message || 'Không lưu được câu hỏi.')
    }
  }

  const handleDelete = async (question) => {
    closeConfirm()
    try {
      await deleteQuestion.mutateAsync({ question })
      push('success', 'Đã xoá câu hỏi.')
      setEditing(null)
    } catch (err) {
      push('error', err.message || 'Không xoá được.')
    }
  }

  const handleSetStatus = async (question, status) => {
    const isPublish = status === 'published'
    closeConfirm()
    try {
      await setStatus.mutateAsync({ question, status })
      push('success', isPublish ? 'Đã xuất bản câu hỏi.' : 'Đã chuyển về bản nháp.')
    } catch (err) {
      push('error', err.message || 'Không đổi được trạng thái.')
    }
  }

  const handleClone = async (question) => {
    try {
      const res = await cloneToPersonal.mutateAsync({ sources: [question] })
      push(
        res.created > 0 ? 'success' : 'info',
        res.created > 0
          ? `Đã sao chép "${questionPreview(question).slice(0, 40)}…" vào kho của bạn.`
          : 'Câu này bạn đã có bản sao trong kho riêng.',
      )
    } catch (err) {
      push('error', err.message || 'Không sao chép được.')
    }
  }

  const TABS = [
    {
      id: SCOPE_GLOBAL,
      label: isAdmin ? 'Kho chung (admin)' : 'Kho chung',
    },
    { id: 'personal', label: 'Kho của tôi' },
  ]

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <EditorialHero
        eyebrow={isAdmin ? 'CMS.' : 'Soạn bài.'}
        title="Ngân hàng"
        em="câu hỏi"
        description={
          isAdmin
            ? 'Kho câu hỏi chung — mọi tham vấn viên đều dùng được.'
            : 'Kho câu hỏi của bạn, dùng để giao bài tập cho bệnh nhân.'
        }
      />

      {/* Stats — 3 EditorialStat */}
      <section
        className="ed-rise grid gap-8 sm:grid-cols-3"
        style={{ animationDelay: '120ms' }}
      >
        <EditorialStat
          value={stats.globalCount}
          caption="Kho chung (admin)"
        />
        <EditorialStat value={stats.personalCount} caption="Kho của tôi" />
        <EditorialStat value={stats.total} caption="Tổng câu đang dùng" />
      </section>

      {canEditHere && (
        <div className="ed-rise flex justify-end" style={{ animationDelay: '160ms' }}>
          <button
            type="button"
            onClick={() => setEditing({ mode: 'create', question: null })}
            className="group inline-flex items-center gap-1.5 border-b-2 border-slate-900 pb-0.5 text-[15px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
          >
            <Plus className="h-4 w-4" /> Thêm câu hỏi
          </button>
        </div>
      )}

      <EditorialTabBar
        tabs={TABS}
        active={tab}
        onChange={(id) => {
          setTab(id)
          setEditing(null)
        }}
      />

      {tab === SCOPE_GLOBAL && !isAdmin && (
        <EditorialCallout
          tone="slate"
          label="Chỉ đọc"
          message={
            <>
              Đây là kho do quản trị viên quản lý, bạn không sửa được. Muốn tu
              biến (đổi đáp án, viết lại câu hỏi cho caseload của mình), bấm{' '}
              <strong>Sao chép về kho của tôi</strong> — bản sao sẽ thuộc về bạn.
            </>
          }
        />
      )}

      {/* Bộ lọc */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[220px] flex-1">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm trong nội dung câu hỏi…"
                className="h-9 pl-8 text-sm"
              />
            </div>
          </div>
          <div className="min-w-[200px]">
            <Select value={topic} onValueChange={setTopic}>
              <SelectTrigger
                aria-label="Lọc theo chủ đề"
                className="h-9 w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-1 text-sm shadow-none focus:border-brand-600 focus:ring-0 data-[placeholder]:text-[var(--color-muted)]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả chủ đề</SelectItem>
                {TOPIC_GROUPS.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[180px]">
            <Select value={type} onValueChange={setType}>
              <SelectTrigger
                aria-label="Lọc theo dạng"
                className="h-9 w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-1 text-sm shadow-none focus:border-brand-600 focus:ring-0 data-[placeholder]:text-[var(--color-muted)]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tất cả dạng</SelectItem>
                {stats.byType.map((t) => (
                  <SelectItem key={t.type} value={t.type}>
                    {TYPE_LABELS[t.type]?.label || t.type} ({t.count})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isAdmin && tab === SCOPE_GLOBAL && (
            <div className="min-w-[200px]">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger
                  aria-label="Lọc theo trạng thái duyệt"
                  className="h-9 w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-1 text-sm shadow-none focus:border-brand-600 focus:ring-0 data-[placeholder]:text-[var(--color-muted)]"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Mọi trạng thái</SelectItem>
                  <SelectItem value="draft">
                    Bản nháp ({global.filter((q) => q.status === 'draft').length})
                  </SelectItem>
                  <SelectItem value="published">
                    Đã xuất bản ({global.filter((q) => q.status === 'published').length})
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {editing && (
        <div className="my-4">
          <QuestionBankEditor
            question={editing.question}
            existingIds={existingIds}
            scope={scopeOfTab}
            // Lay tu current user thay vi hard-code 'admin' (truoc do bi
            // ghi nham 'admin' lam owner khi user demo-admin login).
            // Uu tien: editing.question.createdBy (khi sua) > current user.
            createdBy={editing.question?.createdBy || getCurrentUser()?.id || counselorId || 'admin'}
            onSave={handleSave}
            onCancel={() => setEditing(null)}
          />
        </div>
      )}

      {/* Danh sách */}
      {isLoading ? (
        <EditorialEmpty eyebrow="Tải..." message="Đang lấy ngân hàng câu hỏi." />
      ) : filtered.length === 0 ? (
        <EditorialEmpty
          eyebrow="Trống."
          message={
            search || topic !== 'all' || type !== 'all'
              ? 'Không có câu nào khớp bộ lọc.'
              : tab === SCOPE_GLOBAL
                ? 'Kho chung còn trống.'
                : canEditHere
                  ? 'Bạn chưa có câu hỏi riêng nào. Bấm "Thêm câu hỏi" để bắt đầu.'
                  : 'Bạn chưa có câu hỏi riêng nào.'
          }
        />
      ) : (
        <EditorialSection
          title={
            tab === SCOPE_GLOBAL
              ? isAdmin
                ? 'Kho chung'
                : 'Kho chung (chỉ đọc)'
              : 'Kho của tôi'
          }
          meta={
            <span className="flex items-center gap-4">
              <span>{filtered.length} câu</span>
              {canEditHere && (
                <button
                  type="button"
                  onClick={() => setEditing({ mode: 'create', question: null })}
                  className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm câu hỏi
                </button>
              )}
            </span>
          }
          animationDelay={200}
          className="border-b-0"
        >
          <EditorialRowList stagger={240} increment={50} scroll="Danh sách ngân hàng">
            {filtered.map((q) => (
              <QuestionRow
                key={q.id}
                q={q}
                tab={tab}
                isAdmin={isAdmin}
                canEditHere={canEditHere}
                clonePending={cloneToPersonal.isPending}
                statusPending={setStatus.isPending}
                onClone={handleClone}
                onOpenEdit={() => setEditing({ mode: 'edit', question: q })}
                onOpenConfirm={openConfirm}
              />
            ))}
          </EditorialRowList>
        </EditorialSection>
      )}

      {/* ConfirmAction giữ nguyên pattern modal (out of editorial scope).
          Đặt ở modal portal-style qua context ConfirmAction tự xử lý. */}
      {filtered.map((q) => {
        if (confirmingId !== q.id) return null
        if (confirmAction === 'publish') {
          return (
            <ConfirmAction
              key={q.id}
              open
              onCancel={closeConfirm}
              confirmLabel="Xuất bản"
              prompt="Cho mọi tham vấn viên thấy và dùng câu hỏi này?"
              hint="Bệnh nhân có thể nhận câu này trong bài tập được giao."
              onConfirm={() => handleSetStatus(q, 'published')}
            />
          )
        }
        if (confirmAction === 'unpublish') {
          return (
            <ConfirmAction
              key={q.id}
              open
              onCancel={closeConfirm}
              confirmLabel="Chuyển về nháp"
              prompt="Ẩn câu hỏi này khỏi kho của tham vấn viên?"
              hint="Câu đã giao trong bài tập vẫn giữ nguyên."
              onConfirm={() => handleSetStatus(q, 'draft')}
            />
          )
        }
        if (confirmAction === 'delete') {
          return (
            <ConfirmAction
              key={q.id}
              open
              onCancel={closeConfirm}
              confirmLabel="Xoá khỏi kho"
              prompt="Xoá câu hỏi này khỏi kho?"
              hint="Câu sẽ không còn trong danh sách chọn. Bài tập đã giao vẫn giữ nguyên."
              onConfirm={() => handleDelete(q)}
            />
          )
        }
        return null
      })}
    </div>
  )
}

/**
 * Row 1 câu hỏi — dùng EditorialRow để align với pattern /client.
 *
 * Layout 2 phần:
 *   - Trái: type/topic badges + prompt + explanation
 *   - Phải: action group (clone/publish/unpublish/edit/delete)
 *
 * CTA là inline-link underline; destructive action (xoá) dùng text-rose-700.
 */
function QuestionRow({
  q,
  tab,
  isAdmin,
  canEditHere,
  clonePending,
  statusPending,
  onClone,
  onOpenEdit,
  onOpenConfirm,
}) {
  const qTopic = q.topic || inferTopic(q)
  const topicLabel = TOPIC_GROUPS.find((g) => g.id === qTopic)?.label || 'Khác'
  const typeLabel = TYPE_LABELS[q.type]?.label || q.type

  return (
    <EditorialRow interactive size="lg">
      <div className="flex flex-wrap items-start gap-4">
        {/* Left: meta + prompt */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-slate-500">
              {typeLabel}
            </span>
            <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
              · {topicLabel}
            </span>
            {q.status === 'draft' && (
              <span
                className="text-[11px] uppercase tracking-[0.14em] text-amber-600"
                title="Bản nháp — tham vấn viên chưa thấy câu này"
              >
                · Bản nháp
              </span>
            )}
            {q.clonedFrom && (
              <span className="text-[11px] uppercase tracking-[0.14em] text-slate-400">
                · Sao chép
              </span>
            )}
          </div>

          <p
            className="mt-2 text-[16px] font-medium leading-snug text-slate-900"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {questionPreview(q)}
          </p>

          {q.explanation && (
            <p className="mt-1.5 text-[12px] italic leading-relaxed text-slate-500">
              {q.explanation}
            </p>
          )}
        </div>

        {/* Right: action group — inline-link underline */}
        <div className="flex shrink-0 flex-col items-end gap-2 text-[13px]">
          {tab === SCOPE_GLOBAL && !isAdmin && (
            <button
              type="button"
              onClick={() => onClone(q)}
              disabled={clonePending}
              className="group inline-flex items-center gap-1.5 border-b border-brand-600 pb-0.5 font-medium text-brand-700 transition hover:border-brand-700 disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5" /> Sao chép về kho của tôi
            </button>
          )}
          {canEditHere && isAdmin && q.status === 'draft' && (
            <button
              type="button"
              onClick={() => onOpenConfirm(q.id, 'publish')}
              disabled={statusPending}
              className="group inline-flex items-center gap-1.5 border-b border-emerald-600 pb-0.5 font-medium text-emerald-700 transition hover:border-emerald-700 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> Xuất bản
            </button>
          )}
          {canEditHere && isAdmin && q.status === 'published' && (
            <button
              type="button"
              onClick={() => onOpenConfirm(q.id, 'unpublish')}
              disabled={statusPending}
              className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 font-medium text-slate-900 transition hover:border-slate-700 disabled:opacity-50"
            >
              <Undo2 className="h-3.5 w-3.5" /> Về bản nháp
            </button>
          )}
          {canEditHere && (
            <button
              type="button"
              onClick={onOpenEdit}
              className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
            >
              Sửa
            </button>
          )}
          {canEditHere && isAdmin && (
            <button
              type="button"
              onClick={() => onOpenConfirm(q.id, 'delete')}
              className="group inline-flex items-center gap-1.5 border-b border-rose-600 pb-0.5 font-medium text-rose-700 transition hover:border-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" /> Xoá
            </button>
          )}
        </div>
      </div>
    </EditorialRow>
  )
}
