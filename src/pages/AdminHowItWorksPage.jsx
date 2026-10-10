import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'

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
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

export function AdminHowItWorksPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('how-it-works')
  const { data: steps = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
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

  // Sort theo position asc
  const sorted = [...steps].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>Quy trình</em></h4>
          <p>Các bước trong "Cách thức hoạt động" trên landing.</p>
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
          ) : sorted.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có bước nào.</p>
          ) : (
            <ol className="cbt-stagger space-y-2">
              {sorted.map((s) => (
                <li
                  key={s.id}
                  className="group flex items-center gap-4 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <Badge variant="brand" className="shrink-0">#{s.position}</Badge>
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
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      {editing && (
        <StepModal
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
    position: initial?.position ?? 0,
  })
  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title || '',
        description: initial.description || '',
        icon: initial.icon || '',
        position: initial.position ?? 0,
      })
    }
  }, [initial?.id])
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    const body = {
      ...form,
      position: Number(form.position) || 0,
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
          <DialogDescription>Mỗi bước hiển thị theo thứ tự tăng dần.</DialogDescription>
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
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="i">Icon (lucide-react name)</Label>
              <Input id="i" value={form.icon} onChange={(e) => update({ icon: e.target.value })} placeholder="Heart, Users, ..." maxLength={100} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="p">Thứ tự</Label>
              <Input id="p" type="number" min={0} value={form.position} onChange={(e) => update({ position: e.target.value })} />
            </div>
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
