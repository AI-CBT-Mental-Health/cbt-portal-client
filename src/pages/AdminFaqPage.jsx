import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  Button,
  Card,
  CardContent,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  SortableList,
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'
import { cn } from '@/lib/utils'

export function AdminFaqPage() {
  const { useList, useCreate, useUpdate, useRemove, useReorder } = useContentAdmin('faq')
  const { data: faqs = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const reorderMut = useReorder()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (f) => {
    if (!window.confirm(`Xoá câu hỏi "${f.question}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: f.id })
      notify.success('Đã xoá FAQ.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được FAQ.')
    }
  }

  const handleReorder = async (next) => {
    // Lấy mảng id thuần để gửi lên BE. coerce sang string để tránh lỗi nếu
    // server trả về id là number.
    const ids = next.map((f) => String(f.id))
    // mutation sẽ throw nếu API lỗi → SortableList tự rollback + gọi onError.
    const result = await reorderMut.mutateAsync(ids)
    notify.success('Đã cập nhật thứ tự FAQ.')
    return result
  }

  const handleReorderError = (err) => {
    // Lỗi từ mutation hoặc do caller chủ động throw. notify ngay để user
    // biết rollback xảy ra vì lý do gì (404 endpoint, 500 DB, network, …).
    console.error('[AdminFaqPage] reorder failed:', err)
    notify.error(err?.message || 'Không lưu được thứ tự.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>FAQ</em></h4>
          <p>Câu hỏi thường gặp hiển thị trên landing page. Kéo thả để sắp xếp lại thứ tự.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm câu hỏi
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : faqs.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có FAQ nào.</p>
          ) : (
            <SortableList
              items={faqs}
              keyOf={(f) => f.id}
              onReorder={handleReorder}
              onError={handleReorderError}
              renderItem={(f, { handle, isDragging }) => (
                <li
                  className={cn(
                    'group flex items-start gap-3 rounded-lg border border-[var(--color-border)] p-4 transition-all duration-200',
                    'hover:border-brand-300 hover:shadow-sm',
                    isDragging && 'border-brand-400 shadow-lg',
                  )}
                >
                  {handle}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{f.question}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-[var(--color-muted)]">
                      {f.answer}
                    </p>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(f)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(f)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              )}
            />
          )}
        </CardContent>
      </Card>

      {editing && (
        <FaqModal
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function FaqModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    question: initial?.question || '',
    answer: initial?.answer || '',
  })

  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (isNew) await createMut.mutateAsync(form)
      else await updateMut.mutateAsync({ id: initial.id, ...form })
      notify.success(isNew ? 'Đã thêm FAQ.' : 'Đã cập nhật FAQ.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được FAQ.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm FAQ' : 'Sửa FAQ'}</DialogTitle>
          <DialogDescription>Câu hỏi và câu trả lời hiển thị trên landing.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="q">Câu hỏi *</Label>
            <Input id="q" value={form.question} onChange={(e) => update({ question: e.target.value })} required maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="a">Câu trả lời *</Label>
            <Textarea id="a" rows={4} value={form.answer} onChange={(e) => update({ answer: e.target.value })} required maxLength={4000} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
