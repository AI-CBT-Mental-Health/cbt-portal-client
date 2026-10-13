import {
  BookOpen,
  ChevronRight,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { useToastStore } from '@/app/providers/toastStore'
import { Button, Card, Input, Textarea } from '@/components/ui'
import { apiFetch } from '@/core/http/httpClient'
import { useMyCurricula } from '@/features/curricula/data/useMyCurricula'

/**
 * @file CourseAssignPanel — counselor giao khoá học cho client ngay trong chat.
 *
 * Hai chế độ:
 *  1. "Chọn từ khoá của tôi" — liệt kê `useMyCurricula()`, click 1 khoá → POST
 *     `/api/v1/curricula/enroll` với clientId + curriculumId + counselorId.
 *  2. "Tạo nhanh mới" — form builder rút gọn (tên + mô tả + số buổi),
 *     POST tạo curriculum rồi enroll luôn trong 1 luồng.
 *
 * Sau khi giao thành công: invalidate React Query để ClientChatThreadPage nhận
 * event và render card. Backend hiện push qua REST; client dùng polling nhẹ
 * qua query `useClientEnrollments` để cập nhật.
 *
 * @param {object} props
 * @param {string} [props.threadId] - thread đang chat (hiện chưa dùng, giữ cho
 *   mở rộng sau: ghi nhận audit "giao qua thread X")
 * @param {string} props.clientId  - ID client trong thread
 * @param {string} props.counselorId - ID counselor đang đăng nhập
 */
export function CourseAssignPanel({ threadId: _threadId, clientId, counselorId }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState('pick') // 'pick' | 'create'
  const [submitting, setSubmitting] = useState(false)
  const push = useToastStore((s) => s.push)
  const { data: mineData, isLoading: loadingMine } = useMyCurricula()
  const myCourses = mineData?.curricula || []

  const handleAssignExisting = async (course) => {
    if (submitting) return
    setSubmitting(true)
    try {
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: course.id,
          clientId,
          counselorId,
        }),
      })
      push('success', `Đã giao "${course.title}" cho bệnh nhân.`)
      setOpen(false)
      // Bấm vào xem ngay khoá học vừa giao.
      navigate(`/therapist/courses/${course.id}`)
    } catch (err) {
      push('danger', err?.message || 'Không giao được khoá học.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative">
      <Button
        size="sm"
        variant="brand"
        onClick={() => setOpen((v) => !v)}
        title="Giao khoá học cho bệnh nhân đang chat"
        data-testid="btn-assign-course"
      >
        <BookOpen className="h-4 w-4" /> Giao khoá học
      </Button>

      {open && (
        <div className="absolute right-0 top-full z-30 mt-2 w-96 max-w-[90vw]">
          <Card className="shadow-xl">
            <div className="flex items-center justify-between border-b p-3">
              <h3 className="text-sm font-bold">Giao khoá học cho bệnh nhân</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-gray-100"
                aria-label="Đóng"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex border-b text-xs">
              <button
                type="button"
                onClick={() => setMode('pick')}
                className={`flex-1 px-3 py-2 font-medium ${
                  mode === 'pick'
                    ? 'border-b-2 border-brand-500 text-brand-700'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <BookOpen className="mr-1 inline h-3 w-3" />
                Từ khoá của tôi
              </button>
              <button
                type="button"
                onClick={() => setMode('create')}
                className={`flex-1 px-3 py-2 font-medium ${
                  mode === 'create'
                    ? 'border-b-2 border-brand-500 text-brand-700'
                    : 'text-[var(--color-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <Sparkles className="mr-1 inline h-3 w-3" />
                Tạo nhanh mới
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3">
              {mode === 'pick' ? (
                loadingMine ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--color-muted)]">
                    <Loader2 className="h-3.5 w-5 animate-spin" /> Đang tải...
                  </div>
                ) : myCourses.length === 0 ? (
                  <p className="rounded bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Bạn chưa có khoá học nào — hãy sang tab "Tạo nhanh mới".
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {myCourses.map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAssignExisting(c)}
                          className="flex w-full items-start gap-2 rounded-lg border border-[var(--color-border)] p-2 text-left hover:border-brand-300 hover:bg-brand-50/40 disabled:opacity-50"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-eduwell text-white">
                            <BookOpen className="h-4 w-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-semibold">
                              {c.title}
                            </div>
                            <div className="text-[11px] text-[var(--color-muted)]">
                              {c.sessionCount} buổi · {c.sessionDurationMin} phút
                              {c.shortTitle && c.shortTitle !== c.title ? ` · ${c.shortTitle}` : ''}
                            </div>
                          </div>
                          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--color-muted)]" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              ) : (
                <QuickCreateForm
                  clientId={clientId}
                  counselorId={counselorId}
                  submitting={submitting}
                  setSubmitting={setSubmitting}
                  onDone={() => {
                    setOpen(false)
                  }}
                />
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

/**
 * Form tạo curriculum rút gọn — chỉ hỏi những field bắt buộc. Sau khi tạo xong
 * sẽ tự động giao cho client luôn.
 */
function QuickCreateForm({ clientId, counselorId, submitting, setSubmitting, onDone }) {
  const push = useToastStore((s) => s.push)
  const [form, setForm] = useState({
    title: '',
    summary: '',
    sessionCount: 4,
    sessionDurationMin: 50,
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      push('warning', 'Nhập tên khoá học trước.')
      return
    }
    if (submitting) return
    setSubmitting(true)
    try {
      // 1) Tạo curriculum kèm sessions rỗng (BE bắt buộc ≥1 session).
      const created = await apiFetch('/curricula', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          summary: form.summary.trim() || null,
          sessionDurationMin: form.sessionDurationMin,
          format: 'video',
          techniques: [],
          targetSpecialty: [],
          populationSuitability: ['adults'],
          minSeverity: 'mild',
          maxSeverity: 'moderate',
          sessions: Array.from({ length: form.sessionCount }, (_, i) => ({
            number: i + 1,
            title: `Buổi ${i + 1}`,
            durationMin: form.sessionDurationMin,
            objectives: [],
            agenda: [],
          })),
        }),
      })

      // 2) Enroll ngay cho client.
      await apiFetch('/curricula/enroll', {
        method: 'POST',
        body: JSON.stringify({
          curriculumId: created.id,
          clientId,
          counselorId,
        }),
      })

      push('success', `Đã tạo & giao "${form.title}".`)
      onDone?.()
    } catch (err) {
      push('danger', err?.message || 'Không tạo được khoá học.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div>
        <label htmlFor="qc-title" className="text-xs font-medium">
          Tên khoá học *
        </label>
        <Input
          id="qc-title"
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="VD: CBT cho lo âu — 4 buổi"
          className="h-9"
          required
        />
      </div>
      <div>
        <label htmlFor="qc-summary" className="text-xs font-medium">
          Mô tả ngắn
        </label>
        <Textarea
          id="qc-summary"
          value={form.summary}
          onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
          rows={2}
          placeholder="Tóm tắt cho bệnh nhân hiểu khoá học này nhằm mục đích gì..."
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="qc-count" className="text-xs font-medium">
            Số buổi
          </label>
          <Input
            id="qc-count"
            type="number"
            min={1}
            max={20}
            value={form.sessionCount}
            onChange={(e) => setForm((f) => ({ ...f, sessionCount: Math.max(1, Math.min(20, Number(e.target.value) || 1)) }))}
            className="h-9"
          />
        </div>
        <div>
          <label htmlFor="qc-duration" className="text-xs font-medium">
            Phút/buổi
          </label>
          <Input
            id="qc-duration"
            type="number"
            min={15}
            max={180}
            step={5}
            value={form.sessionDurationMin}
            onChange={(e) => setForm((f) => ({ ...f, sessionDurationMin: Math.max(15, Math.min(180, Number(e.target.value) || 50)) }))}
            className="h-9"
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" variant="brand" size="sm" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tạo...
            </>
          ) : (
            <>
              <Plus className="h-3.5 w-3.5" /> Tạo & giao
            </>
          )}
        </Button>
      </div>
    </form>
  )
}