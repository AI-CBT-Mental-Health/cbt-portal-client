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
  Textarea,
} from '@/components/ui'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

const TYPE_OPTIONS = [
  { value: 'emergency', label: 'Cấp cứu' },
  { value: 'mental-health', label: 'Sức khỏe tâm thần' },
  { value: 'crisis', label: 'Khủng hoảng' },
  { value: 'support', label: 'Hỗ trợ' },
  { value: 'youth', label: 'Thanh thiếu niên' },
  { value: 'women', label: 'Phụ nữ' },
  { value: 'other', label: 'Khác' },
]

export function AdminCrisisResourcesPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('crisis-resources')
  const { data: items = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (r) => {
    if (!window.confirm(`Xoá đường dây "${r.name}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: r.id })
      notify.success('Đã xoá.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>hotline khẩn cấp</em></h4>
          <p>Đường dây hỗ trợ hiển thị ở CrisisBanner + trang khủng hoảng.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm đường dây
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có hotline nào.</p>
          ) : (
            <ul className="cbt-stagger space-y-2">
              {items.map((r) => (
                <li
                  key={r.id}
                  className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{r.name}</h3>
                    <p className="mt-0.5 text-sm font-mono text-brand-700">{r.phone}</p>
                    {r.description && (
                      <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-muted)]">
                        {r.description}
                      </p>
                    )}
                  </div>
                  <Badge variant="outline">{TYPE_OPTIONS.find(t => t.value === r.type)?.label || r.type}</Badge>
                  {r.region && <Badge variant="brand" className="text-[10px]">{r.region}</Badge>}
                  {r.availability && <Badge variant="success" className="text-[10px]">{r.availability}</Badge>}
                  {!r.published && <Badge variant="warning">Nháp</Badge>}
                  <Button variant="ghost" size="icon" onClick={() => setEditing(r)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(r)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <CrisisModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function CrisisModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    phone: initial?.phone || '',
    availability: initial?.availability || '',
    region: initial?.region || '',
    type: initial?.type || 'mental-health',
    description: initial?.description || '',
    languages: Array.isArray(initial?.languages) ? initial.languages.join(', ') : '',
    published: initial?.published ?? true,
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.phone.trim()) {
      notify.error('Tên và số điện thoại là bắt buộc.')
      return
    }
    const body = {
      ...form,
      availability: form.availability?.trim() || null,
      region: form.region?.trim() || null,
      description: form.description?.trim() || null,
      languages: form.languages
        ? form.languages.split(',').map(s => s.trim()).filter(Boolean)
        : null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm hotline.' : 'Đã cập nhật.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm hotline' : 'Sửa hotline'}</DialogTitle>
          <DialogDescription>Hiển thị trên CrisisBanner và trang khủng hoảng.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="n">Tên *</Label>
            <Input id="n" value={form.name} onChange={(e) => update({ name: e.target.value })} required maxLength={255} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="p">Số điện thoại *</Label>
            <Input id="p" value={form.phone} onChange={(e) => update({ phone: e.target.value })} required maxLength={64} placeholder="115 hoặc 0984 xxx xxx" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="av">Thời gian</Label>
              <Input id="av" value={form.availability} onChange={(e) => update({ availability: e.target.value })} maxLength={100} placeholder="24/7" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rg">Khu vực</Label>
              <Input id="rg" value={form.region} onChange={(e) => update({ region: e.target.value })} maxLength={100} placeholder="Toàn quốc" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="tp">Loại</Label>
            <select
              id="tp"
              value={form.type}
              onChange={(e) => update({ type: e.target.value })}
              className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
            >
              {TYPE_OPTIONS.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lng">Ngôn ngữ (phân cách bằng dấu phẩy)</Label>
            <Input id="lng" value={form.languages} onChange={(e) => update({ languages: e.target.value })} placeholder="Tiếng Việt, English" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="d">Mô tả</Label>
            <Textarea id="d" rows={2} value={form.description} onChange={(e) => update({ description: e.target.value })} maxLength={2000} />
          </div>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={form.published} onChange={(e) => update({ published: e.target.checked })} className="h-4 w-4" />
            <span className="text-sm">Đã xuất bản</span>
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
