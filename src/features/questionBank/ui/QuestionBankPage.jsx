import { BookMarked, Copy, Filter, Plus, Search, Send, Trash2, Undo2, Users } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Button, Card, CardContent, Input } from '@/components/ui'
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
import { TOPIC_GROUPS, filterBankQuestions, inferTopic, questionPreview } from '@/features/quiz/domain/quizBankFilter'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
import { cn } from '@/lib/utils'

/**
 * @file QuestionBankPage — giao diện quản lý ngân hàng câu hỏi, dùng chung cho
 * admin và tham vấn viên.
 *
 * Khác biệt giữa 2 role nằm hoàn toàn ở dữ liệu + quyền, không nhân bản giao
 * diện:
 *
 *   Admin      → thấy tab "Kho chung", thêm/sửa/xoá, đánh dấu xuất bản.
 *   Tham vấn viên → thấy tab "Kho của tôi" (mặc định) + "Kho chung" chỉ đọc,
 *                  có nút "Sao chép về kho của tôi" để tu biến câu của admin.
 *
 * @param {object} props
 * @param {string} props.userRole - 'admin' | 'therapist'. Tên prop có `user` ở
 *   trước vì `role` trong JSX bị ESLint hiểu nhầm thành ARIA role.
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
  const [editing, setEditing] = useState(null) // { mode:'create'|'edit', question }
  // Hộp xác nhận inline: chỉ 1 câu mở xác nhận tại 1 thời điểm. Dùng 2 state
  // thay vì 1 object để render so sánh id nhanh và tránh tạo object mới mỗi
  // lần render.
  const [confirmingId, setConfirmingId] = useState(null)
  const [confirmAction, setConfirmAction] = useState(null) // 'publish'|'unpublish'|'delete'

  const openConfirm = (id, action) => {
    setConfirmingId(id)
    setConfirmAction(action)
  }
  // Đóng hộp xác nhận sau khi hành động chạy xong.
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
  // Thống kê tính trên `global + personal` đã lọc chứ không phải `all`: `all`
  // còn chứa bản nháp của admin mà tham vấn viên không được thấy — đếm vào
  // thẻ thống kê sẽ khiến con số không khớp với danh sách họ nhìn thấy.
  const visibleAll = useMemo(() => [...global, ...personal], [global, personal])
  const stats = useMemo(() => bankStats(visibleAll), [visibleAll])
  const existingIds = useMemo(() => all.map((q) => q.id), [all])

  const scopeOfTab = tab === SCOPE_GLOBAL ? SCOPE_GLOBAL : 'personal'
  // Tham vấn viên KHÔNG sửa được câu của kho chung — nút sửa ẩn đi.
  const canEditHere = isAdmin ? scopeOfTab === SCOPE_GLOBAL : scopeOfTab === 'personal'

  const handleSave = async (question) => {
    try {
      await saveQuestion.mutateAsync({ ...question, createdBy: question.createdBy || counselorId })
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

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>{isAdmin ? 'CMS' : 'Soạn bài'}</h6>
        <h4>
          Ngân hàng <em>câu hỏi</em>
        </h4>
        <p>
          {isAdmin
            ? 'Kho câu hỏi chung — mọi tham vấn viên đều dùng được.'
            : 'Kho câu hỏi của bạn, dùng để giao bài tập cho bệnh nhân.'}
        </p>
      </div>

      {/* Thống kê */}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={BookMarked} label="Kho chung (admin)" value={stats.globalCount} />
        <StatCard icon={Users} label="Kho của tôi" value={stats.personalCount} />
        <StatCard icon={Filter} label="Tổng câu đang dùng" value={stats.total} />
      </div>

      {/* 2 tab */}
      <div className="flex flex-wrap items-center gap-2">
        <TabButton
          active={tab === SCOPE_GLOBAL}
          onClick={() => {
            setTab(SCOPE_GLOBAL)
            setEditing(null)
          }}
          label="Kho chung (admin)"
          count={global.length}
        />
        <TabButton
          active={tab === 'personal'}
          onClick={() => {
            setTab('personal')
            setEditing(null)
          }}
          label="Kho của tôi"
          count={personal.length}
        />
      </div>

      {tab === SCOPE_GLOBAL && !isAdmin && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-3 text-xs text-blue-800">
            Đây là kho do quản trị viên quản lý, bạn không sửa được. Muốn tu biến
            (đổi đáp án, viết lại câu hỏi cho caseload của mình), bấm{' '}
            <strong>Sao chép về kho của tôi</strong> — bản sao sẽ thuộc về bạn.
          </CardContent>
        </Card>
      )}

      {/* Bộ lọc */}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[220px] flex-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-[var(--color-muted)]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm trong nội dung câu hỏi…"
              className="h-9 pl-8 text-sm"
            />
          </div>
        </div>
        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="cbt-input-pill h-9 w-auto text-sm"
        >
          <option value="all">Tất cả chủ đề</option>
          {TOPIC_GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="cbt-input-pill h-9 w-auto text-sm"
        >
          <option value="all">Tất cả dạng</option>
          {stats.byType.map((t) => (
            <option key={t.type} value={t.type}>
              {TYPE_LABELS[t.type]?.label || t.type} ({t.count})
            </option>
          ))}
        </select>
        {/* Bộ lọc trạng thái chỉ có ý nghĩa với admin ở kho chung: câu nháp là
            việc soạn dở cần theo dõi, còn tham vấn viên không thấy nháp nên
            lọc theo nó chỉ gây nhầm lẫn. */}
        {isAdmin && tab === SCOPE_GLOBAL && (
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="cbt-input-pill h-9 w-auto text-sm"
            aria-label="Lọc theo trạng thái duyệt"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="draft">Bản nháp ({global.filter((q) => q.status === 'draft').length})</option>
            <option value="published">
              Đã xuất bản ({global.filter((q) => q.status === 'published').length})
            </option>
          </select>
        )}
        {canEditHere && (
          <Button variant="brand" size="sm" onClick={() => setEditing({ mode: 'create' })}>
            <Plus className="h-4 w-4" /> Thêm câu hỏi
          </Button>
        )}
      </div>
      {editing && (
        <QuestionBankEditor
          question={editing.question}
          existingIds={existingIds}
          scope={scopeOfTab}
          createdBy={scopeOfTab === SCOPE_GLOBAL ? 'admin' : counselorId}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      )}

      {/* Danh sách */}
      {isLoading ? (
        <p className="text-sm text-[var(--color-muted)]">Đang tải ngân hàng câu hỏi…</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-sm text-[var(--color-muted)]">
            {search || topic !== 'all' || type !== 'all' ? (
              'Không có câu nào khớp bộ lọc.'
            ) : tab === SCOPE_GLOBAL ? (
              'Kho chung còn trống.'
            ) : (
              <>
                Bạn chưa có câu hỏi riêng nào.{' '}
                {canEditHere && 'Bấm "Thêm câu hỏi" để bắt đầu.'}
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((q) => {
            const qTopic = q.topic || inferTopic(q)
            const topicLabel = TOPIC_GROUPS.find((g) => g.id === qTopic)?.label || 'Khác'
            return (
              <Card key={q.id} className="transition hover:border-brand-300">
                <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="brand" className="text-[10px]">
                        {TYPE_LABELS[q.type]?.label || q.type}
                      </Badge>
                      <Badge variant="info" className="text-[10px]">
                        {topicLabel}
                      </Badge>
                      {q.status === 'draft' && (
                        <Badge variant="warning" className="text-[10px]" title="Bản nháp — tham vấn viên chưa thấy câu này">
                          Bản nháp · chưa cho bác sĩ dùng
                        </Badge>
                      )}
                      {q.clonedFrom && (
                        <Badge variant="default" className="text-[10px]">
                          Sao chép
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-medium">
                      {questionPreview(q)}
                    </p>
                    {q.explanation && (
                      <p className="mt-1 text-[11px] italic text-[var(--color-muted)]">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    {tab === SCOPE_GLOBAL && !isAdmin && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleClone(q)}
                        disabled={cloneToPersonal.isPending}
                      >
                        <Copy className="h-3.5 w-3.5" /> Sao chép về kho của tôi
                      </Button>
                    )}
                    {canEditHere && isAdmin && q.status === 'draft' && (
                      <Button
                        variant="brand"
                        size="sm"
                        onClick={() => openConfirm(q.id, 'publish')}
                        disabled={setStatus.isPending}
                      >
                        <Send className="h-3.5 w-3.5" /> Xuất bản
                      </Button>
                    )}
                    {canEditHere && isAdmin && q.status === 'published' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openConfirm(q.id, 'unpublish')}
                        disabled={setStatus.isPending}
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Về bản nháp
                      </Button>
                    )}
                    {canEditHere && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditing({ mode: 'edit', question: q })}
                      >
                        Sửa
                      </Button>
                    )}
                    {canEditHere && isAdmin && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => openConfirm(q.id, 'delete')}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Xoá
                      </Button>
                    )}
                  </div>
                </CardContent>
                {/* Xác nhận nằm ở dòng riêng dưới card: hộp xác nhận rộng hơn
                    hẳn hàng nút, nhồi vào cùng hàng sẽ vỡ layout trên màn
                    hình hẹp. */}
                {confirmingId === q.id && (
                  <CardContent className="border-t pt-3">
                    {confirmAction === 'publish' && (
                      <ConfirmAction
                        open
                        onCancel={closeConfirm}
                        confirmLabel="Xuất bản"
                        prompt="Cho mọi tham vấn viên thấy và dùng câu hỏi này?"
                        hint="Bệnh nhân có thể nhận câu này trong bài tập được giao."
                        onConfirm={() => handleSetStatus(q, 'published')}
                      />
                    )}
                    {confirmAction === 'unpublish' && (
                      <ConfirmAction
                        open
                        onCancel={closeConfirm}
                        confirmLabel="Chuyển về nháp"
                        prompt="Ẩn câu hỏi này khỏi kho của tham vấn viên?"
                        hint="Câu đã giao trong bài tập vẫn giữ nguyên."
                        onConfirm={() => handleSetStatus(q, 'draft')}
                      />
                    )}
                    {confirmAction === 'delete' && (
                      <ConfirmAction
                        open
                        onCancel={closeConfirm}
                        confirmLabel="Xoá khỏi kho"
                        prompt="Xoá câu hỏi này khỏi kho?"
                        hint="Câu sẽ không còn trong danh sách chọn. Bài tập đã giao vẫn giữ nguyên."
                        onConfirm={() => handleDelete(q)}
                      />
                    )}
                  </CardContent>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <div className="text-2xl font-bold leading-none">{value}</div>
          <div className="text-xs text-[var(--color-muted)]">{label}</div>
        </div>
      </CardContent>
    </Card>
  )
}

function TabButton({ active, onClick, label, count }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full px-3.5 py-1.5 text-sm font-semibold transition',
        active
          ? 'bg-brand-600 text-white'
          : 'bg-gray-100 text-[var(--color-muted)] hover:bg-gray-200',
      )}
    >
      {label} ({count})
    </button>
  )
}
