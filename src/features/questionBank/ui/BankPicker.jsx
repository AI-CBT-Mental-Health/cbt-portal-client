import { Copy, Library, Plus, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { useToastStore } from '@/app/providers/toastStore'
import { Badge, Button, Card, CardContent, Input } from '@/components/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { getCurrentUser } from '@/data/mockAuth'
import {
  useCloneQuestionsToPersonal,
  useQuestionBankByScope,
} from '@/features/questionBank/data/useQuestionBank'
import { SCOPE_GLOBAL } from '@/features/questionBank/domain/questionBank'
import {
  TOPIC_GROUPS,
  filterBankQuestions,
  inferTopic,
  questionPreview,
} from '@/features/quiz/domain/quizBankFilter'
import { TYPE_LABELS } from '@/features/quiz/domain/quizSchema'
import { cn } from '@/lib/utils'

/**
 * @file BankPicker — 2 tab kho câu hỏi trong QuizBuilder.
 *
 *   Tab "Kho chung (admin)" — câu do quản trị viên soạn, dùng được ngay.
 *   Tab "Kho của tôi"        — câu bác sĩ tự soạn hoặc đã sao chép về.
 *
 * Nút "Sao chép về kho của tôi" chỉ hiện ở tab kho chung: bản trong kho chung
 * là tài sản chung, muốn sửa (đổi đáp án cho phù hợp caseload) thì phải có
 * bản sao thuộc sở hữu riêng — tránh việc 1 bác sĩ sửa làm đổi câu của tất cả.
 *
 * @param {object} props
 * @param {function} props.onPick - (question) => void, thêm câu vào quiz đang soạn
 */
export function BankPicker({ onPick }) {
  const user = getCurrentUser()
  const isAdmin = user?.role === 'admin'
  const { global, personal } = useQuestionBankByScope()
  const cloneToPersonal = useCloneQuestionsToPersonal()
  const push = useToastStore((s) => s.push)

  // Admin đang ở kho chung; bác sĩ mặc định kho riêng cho khỏi lẫn.
  const [tab, setTab] = useState(isAdmin ? SCOPE_GLOBAL : 'personal')
  const [search, setSearch] = useState('')
  const [topic, setTopic] = useState('all')

  const source = tab === SCOPE_GLOBAL ? global : personal
  const visible = useMemo(
    () => filterBankQuestions(source, { search, topic }),
    [source, search, topic],
  )

  const handleClone = async (q) => {
    try {
      const res = await cloneToPersonal.mutateAsync({ sources: [q] })
      push(
        res.created > 0 ? 'success' : 'info',
        res.created > 0
          ? 'Đã sao chép vào kho của bạn — sửa thoải mái, không ảnh hưởng câu gốc.'
          : 'Bạn đã có bản sao câu này trong kho riêng.',
      )
    } catch (err) {
      push('error', err.message || 'Không sao chép được câu hỏi.')
    }
  }

  if (global.length === 0 && personal.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <Library className="mx-auto h-9 w-9 text-[var(--color-muted)]" />
          <h4 className="mt-2 text-sm font-bold">Ngân hàng câu hỏi còn trống</h4>
          <p className="mt-1 text-xs text-[var(--color-muted)]">
            Sang tab{' '}
            <a href="/therapist/quiz-bank" className="font-semibold text-brand-700 underline">
              Ngân hàng câu hỏi
            </a>{' '}
            để soạn câu trước, rồi quay lại đây kéo vào bài.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <TabButton
          active={tab === SCOPE_GLOBAL}
          onClick={() => setTab(SCOPE_GLOBAL)}
          label="Kho chung (admin)"
          count={global.length}
        />
        <TabButton
          active={tab === 'personal'}
          onClick={() => setTab('personal')}
          label="Kho của tôi"
          count={personal.length}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm câu hỏi…"
            className="h-9 pl-8 text-sm"
            aria-label="Tìm câu hỏi trong kho"
          />
        </div>
        <Select
          value={topic}
          onValueChange={setTopic}
        >
          <SelectTrigger
            className="cbt-input-pill h-9 w-auto text-sm"
            aria-label="Lọc theo chủ đề"
          >
            <SelectValue placeholder="— Mọi chủ đề —" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">— Mọi chủ đề —</SelectItem>
            {TOPIC_GROUPS.map((g) => (
              <SelectItem key={g.id} value={g.id}>
                {g.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-[var(--color-muted)]">
          Không có câu nào khớp bộ lọc.
        </p>
      ) : (
        <div className="max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
          {visible.map((q) => {
            const qTopic = q.topic || inferTopic(q)
            const topicLabel = TOPIC_GROUPS.find((g) => g.id === qTopic)?.label || 'Khác'
            return (
              <div
                key={q.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-[var(--color-border)] p-2.5 transition hover:border-brand-300"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="brand" className="text-[11px]">
                      {TYPE_LABELS[q.type]?.label || q.type}
                    </Badge>
                    <Badge variant="info" className="text-[11px]">
                      {topicLabel}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs font-medium">{questionPreview(q)}</p>
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {tab === SCOPE_GLOBAL && !isAdmin && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-[11px]"
                      onClick={() => handleClone(q)}
                      disabled={cloneToPersonal.isPending}
                    >
                      <Copy className="h-3 w-3" /> Sao chép
                    </Button>
                  )}
                  <Button
                    variant="brand"
                    size="sm"
                    className="h-7 text-[11px]"
                    onClick={() => onPick(q)}
                  >
                    <Plus className="h-3 w-3" /> Thêm vào bài
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function TabButton({ active, onClick, label, count }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'rounded-full px-3 py-1 text-xs font-semibold transition',
        active
          ? 'bg-brand-600 text-white'
          : 'bg-gray-100 text-[var(--color-muted)] hover:bg-gray-200',
      )}
    >
      {label} ({count})
    </button>
  )
}
