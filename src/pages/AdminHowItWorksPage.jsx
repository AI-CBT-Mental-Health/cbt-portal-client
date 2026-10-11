import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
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

export function AdminHowItWorksPage() {
  const { useList, useCreate, useUpdate, useRemove, useReorder } = useContentAdmin('how-it-works')
  const { data: steps = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const reorderMut = useReorder()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (s) => {
    if (!window.confirm(`Xoá bước "${s.title}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: s.id })
      notify.success('Đã xoá bước.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được bước.')
    }
  }

  const handleReorder = async (next) => {
    const ids = next.map((s) => String(s.id))
    const result = await reorderMut.mutateAsync(ids)
    notify.success('Đã cập nhật thứ tự bước.')
    return result
  }

  const handleReorderError = (err) => {
    console.error('[AdminHowItWorksPage] reorder failed:', err)
    notify.error(err?.message || 'Không lưu được thứ tự.')
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>Quy trình</em></h4>
          <p>Các bước trong "Cách thức hoạt động" trên landing. Kéo thả để sắp xếp lại.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm bước
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : steps.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có bước nào.</p>
          ) : (
            <SortableList
              items={steps}
              keyOf={(s) => s.id}
              onReorder={handleReorder}
              onError={handleReorderError}
              renderItem={(s, { handle, isDragging }, index) => (
                <li
                  className={cn(
                    'group flex items-center gap-4 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200',
                    'hover:border-brand-300 hover:shadow-sm',
                    isDragging && 'border-brand-400 shadow-lg',
                  )}
                >
                  {handle}
                  <Badge variant="brand" className="shrink-0">#{index + 1}</Badge>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{s.title}</h3>
                    {s.description && (
                      <p className="mt-0.5 line-clamp-2 text-xs text-[var(--color-muted)]">
                        {s.description}
                      </p>
                    )}
                  </div>
                  {s.icon && <Badge variant="outline">{s.icon}</Badge>}
                  <Button variant="ghost" size="icon" onClick={() => setEditing(s)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(s)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              )}
            />
          )}
        </CardContent>
      </Card>

      {editing && (
        <StepModal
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

function StepModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    title: initial?.title || '',
    description: initial?.description || '',
    icon: initial?.icon || '',
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    const body = {
      ...form,
      description: form.description?.trim() || null,
      icon: form.icon?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm bước.' : 'Đã cập nhật bước.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được bước.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm bước' : 'Sửa bước'}</DialogTitle>
          <DialogDescription>Mỗi bước hiển thị theo thứ tự tăng dần. Sắp xếp lại bằng cách kéo thả trên danh sách.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="t">Tiêu đề *</Label>
            <Input id="t" value={form.title} onChange={(e) => update({ title: e.target.value })} required maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d">Mô tả</Label>
            <Textarea id="d" rows={3} value={form.description} onChange={(e) => update({ description: e.target.value })} maxLength={4000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="i">Icon (lucide-react name)</Label>
            <Input id="i" value={form.icon} onChange={(e) => update({ icon: e.target.value })} placeholder="Heart, Users, ..." maxLength={100} />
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
