import { useState } from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Save,
  Search,
  ShieldAlert,
  StickyNote,
  Trash2,
  User as UserIcon,
} from 'lucide-react'

import {
  Alert,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { detectCrisis } from '@/features/chat/domain/crisisDetector'
import { useToastStore } from '@/app/providers/toastStore'

/**
 * @file SupervisorThreadsPage — giám sát threads realtime với crisis detection.
 * Hiển thị threads theo severity, tìm kiếm, note nhanh.
 */
const MOCK_THREADS = [
  {
    id: 't-1',
    client: 'Nguyễn Văn A',
    counselor: 'TS. Trần Thanh Hà',
    lastMessage: 'Mình cảm thấy mọi thứ đều vô nghĩa, không muốn làm gì cả',
    severity: 'medium',
    timestamp: '2026-10-04T08:30',
    unread: true,
  },
  {
    id: 't-2',
    client: 'Trần Thị B',
    counselor: 'ThS. Nguyễn Minh Khoa',
    lastMessage: 'Hôm nay mình tập deep-breathing 3 lần, tâm trạng tốt hơn nhiều!',
    severity: 'none',
    timestamp: '2026-10-04T07:45',
    unread: false,
  },
  {
    id: 't-3',
    client: 'Lê Văn C',
    counselor: 'TS. Lê Thị Mai Anh',
    lastMessage: 'Mình nghĩ đến việc tự tử nhiều hơn tuần trước',
    severity: 'high',
    timestamp: '2026-10-04T09:15',
    unread: true,
  },
  {
    id: 't-4',
    client: 'Phạm K.D',
    counselor: 'TS. Hoàng Văn Nam',
    lastMessage: 'Mình vừa hoàn thành Thought Record 7-cột, tâm trạng cải thiện rõ',
    severity: 'low',
    timestamp: '2026-10-04T06:20',
    unread: false,
  },
]

const severityMeta = {
  high: { label: 'CRISIS', color: 'destructive', icon: ShieldAlert },
  medium: { label: 'Cảnh báo', color: 'warning', icon: AlertTriangle },
  low: { label: 'Theo dõi', color: 'info', icon: Eye },
  none: { label: 'Bình thường', color: 'success', icon: CheckCircle2 },
}

export function SupervisorThreadsPage() {
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const [notes, setNotes] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('supervisor-thread-notes') || '{}')
    } catch {
      return {}
    }
  })
  const [draft, setDraft] = useState('')
  const push = useToastStore((s) => s.push)

  const filtered = MOCK_THREADS.filter((t) => {
    if (filter !== 'all' && t.severity !== filter) return false
    if (search && !t.client.toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const selected = filtered.find((t) => t.id === selectedId) || filtered[0]

  const saveNote = () => {
    if (!draft.trim() || !selected) return
    const updated = { ...notes, [selected.id]: draft }
    setNotes(updated)
    localStorage.setItem('supervisor-thread-notes', JSON.stringify(updated))
    setDraft('')
    push('success', 'Đã lưu ghi chú')
  }

  const crisisCount = MOCK_THREADS.filter((t) => t.severity === 'high').length
  const mediumCount = MOCK_THREADS.filter((t) => t.severity === 'medium').length

  return (
    <div className="space-y-6">
      <div className="cbt-section-heading" data-divider="true">
        <h6>Giám sát</h6>
        <h4>Threads <em>chat</em></h4>
        <p>Giám sát realtime các thread chat giữa client và therapist.</p>
      </div>

      {/* Stats */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">CRISIS</span>
              <ShieldAlert className="h-4 w-4 text-red-500" />
            </div>
            <div className="text-2xl font-bold text-red-600">{crisisCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Cảnh báo</span>
              <AlertTriangle className="h-4 w-4 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-amber-600">{mediumCount}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm text-[var(--color-muted)]">Bình thường</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="text-2xl font-bold text-emerald-600">
              {MOCK_THREADS.length - crisisCount - mediumCount}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 p-3">
          <Filter className="h-4 w-4 text-[var(--color-muted)]" />
          {[
            { id: 'all', label: 'Tất cả' },
            { id: 'high', label: 'CRISIS' },
            { id: 'medium', label: 'Cảnh báo' },
            { id: 'low', label: 'Theo dõi' },
            { id: 'none', label: 'Bình thường' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={`cbt-filter-pill ${filter === f.id ? 'active' : ''}`}
            >
              {f.label}
            </button>
          ))}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
            <Input
              placeholder="Tìm theo tên..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Thread list */}
        <div className="space-y-2 lg:col-span-1">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Không có thread</p>
          ) : (
            filtered.map((t) => {
              const meta = severityMeta[t.severity]
              const Icon = meta.icon
              const crisisAnalysis = detectCrisis(t.lastMessage)
              return (
                <button
                  key={t.id}
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full rounded-lg border p-3 text-left transition ${
                    selected?.id === t.id
                      ? 'border-brand-500 bg-brand-50'
                      : t.severity === 'high'
                        ? 'border-red-300 bg-red-50'
                        : t.severity === 'medium'
                          ? 'border-amber-300 bg-amber-50'
                          : 'border-[var(--color-border)] hover:border-brand-300'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-700">
                      {t.client.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1">
                        <span className="truncate text-sm font-bold">{t.client}</span>
                        {t.unread && <span className="h-2 w-2 rounded-full bg-red-500" />}
                      </div>
                      <div className="truncate text-xs text-[var(--color-muted)]">
                        với {t.counselor}
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs">{t.lastMessage}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <Badge variant={meta.color} className="text-[10px]">
                          <Icon className="mr-1 inline h-3 w-3" />
                          {meta.label}
                        </Badge>
                        <span className="text-[10px] text-[var(--color-muted)]">
                          <Clock className="inline h-3 w-3" /> {t.timestamp.slice(11, 16)}
                        </span>
                      </div>
                      {crisisAnalysis.flaggedTerms.length > 0 && (
                        <div className="mt-1 text-[10px] italic text-red-700">
                          🚨 Flagged: {crisisAnalysis.flaggedTerms.join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>

        {/* Detail */}
        <div className="lg:col-span-2">
          {selected ? <ThreadDetail thread={selected} note={notes[selected.id]} draft={draft} setDraft={setDraft} onSave={saveNote} /> : (
            <Card>
              <CardContent className="p-12 text-center text-[var(--color-muted)]">
                Chọn thread để xem chi tiết
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}

function ThreadDetail({ thread, note, draft, setDraft, onSave }) {
  const meta = severityMeta[thread.severity]
  const Icon = meta.icon
  const crisis = detectCrisis(thread.lastMessage)

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700">
              <UserIcon className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold">{thread.client}</h3>
              <p className="text-xs text-[var(--color-muted)]">
                với {thread.counselor} • {thread.timestamp}
              </p>
            </div>
          </div>
          <Badge variant={meta.color}>
            <Icon className="mr-1 inline h-3 w-3" /> {meta.label}
          </Badge>
        </div>

        {thread.severity === 'high' && (
          <Alert variant="crisis">
            <strong>CRISIS DETECTED.</strong> Cần review ngay lập tức. Đã flag các thuật ngữ: {crisis.flaggedTerms.join(', ')}.
          </Alert>
        )}

        <div className="rounded-lg bg-brand-50 p-4">
          <p className="text-sm">{thread.lastMessage}</p>
        </div>

        {/* Crisis actions */}
        {thread.severity === 'high' && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
            <strong className="text-red-900">Hành động khẩn cấp:</strong>
            <ul className="mt-1 list-disc pl-5 text-red-800">
              <li>Thông báo therapist xử lý trong 5 phút</li>
              <li>Đảm bảo client đã nhận hotline 111/115</li>
              <li>Yêu cầu tạo Safety Plan</li>
              <li>Audit trail cho admin</li>
            </ul>
          </div>
        )}

        {/* Note */}
        <div className="space-y-2 border-t pt-4">
          <SectionHeading eyebrow="Ghi chú giám sát" title="Supervisor note" />
          {note && (
            <div className="rounded-lg bg-emerald-50 p-3 text-sm">
              <strong>Note đã lưu:</strong> {note}
            </div>
          )}
          <Textarea
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Ghi chú nhanh về thread này..."
          />
          <div className="flex justify-end">
            <Button variant="brand" onClick={onSave} disabled={!draft.trim()}>
              <Save className="h-4 w-4" /> Lưu note
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}