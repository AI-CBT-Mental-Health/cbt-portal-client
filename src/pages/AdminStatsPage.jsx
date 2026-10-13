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
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

export function AdminStatsPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('platform-stats')
  const { data: items = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (s) => {
    if (!window.confirm(`Xoá số liệu "${s.label}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: s.id })
      notify.success('Đã xoá số liệu.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được số liệu.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>số liệu nền tảng</em></h4>
          <p>Các con số hiển thị ở "StatsRow" trên landing.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm số liệu
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có số liệu nào.</p>
          ) : (
            <ul className="cbt-stagger space-y-2">
              {items.map((s) => (
                <li
                  key={s.id}
                  className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <Badge variant="brand" className="shrink-0">{s.key}</Badge>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{s.label}</h3>
                    <div className="mt-0.5 text-xs text-[var(--color-muted)]">
                      Value: <strong className="text-brand-700">{s.value}{s.suffix || ''}</strong>
                      {s.source && <> · Nguồn: {s.source}</>}
                      {s.icon && <> · Icon: {s.icon}</>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(s)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(s)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <StatModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function StatModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    key: initial?.key || '',
    value: initial?.value ?? 0,
    suffix: initial?.suffix || '',
    label: initial?.label || '',
    source: initial?.source || '',
    icon: initial?.icon || '',
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.key.trim() || !form.label.trim()) {
      notify.error('Key và Label là bắt buộc.')
      return
    }
    const body = {
      ...form,
      value: Number(form.value) || 0,
      suffix: form.suffix?.trim() || null,
      source: form.source?.trim() || null,
      icon: form.icon?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm số liệu.' : 'Đã cập nhật.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm số liệu' : 'Sửa số liệu'}</DialogTitle>
          <DialogDescription>Key là mã định danh không dấu, dùng để tra cứu.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="k">Key * (vd: therapists, sessions, satisfaction)</Label>
            <Input id="k" value={form.key} onChange={(e) => update({ key: e.target.value })} required maxLength={64} disabled={!isNew} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lbl">Label * (vd: "Tham vấn viên")</Label>
            <Input id="lbl" value={form.label} onChange={(e) => update({ label: e.target.value })} required maxLength={255} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="v">Giá trị</Label>
              <Input id="v" type="number" value={form.value} onChange={(e) => update({ value: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sf">Hậu tố (vd: %, +, K)</Label>
              <Input id="sf" value={form.suffix} onChange={(e) => update({ suffix: e.target.value })} maxLength={20} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="ic">Icon (lucide-react name)</Label>
              <Input id="ic" value={form.icon} onChange={(e) => update({ icon: e.target.value })} placeholder="Users, Heart, Award, ..." maxLength={100} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="sr">Nguồn (vd: "Theo khảo sát 2024")</Label>
              <Input id="sr" value={form.source} onChange={(e) => update({ source: e.target.value })} maxLength={255} />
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
