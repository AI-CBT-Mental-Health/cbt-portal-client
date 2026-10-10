import { Edit, Loader2, Plus, Star, Trash2 } from 'lucide-react'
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
import { FileUpload } from '@/components/ui/file-upload'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

export function AdminTestimonialsPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('testimonials')
  const { data: items = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (t) => {
    if (!window.confirm(`Xoá cảm nhận của "${t.name}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: t.id })
      notify.success('Đã xoá cảm nhận.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được cảm nhận.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>cảm nhận</em></h4>
          <p>Lời chứng thực hiển thị trên landing.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm cảm nhận
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có cảm nhận nào.</p>
          ) : (
            <ul className="cbt-stagger space-y-2">
              {items.map((t) => (
                <li
                  key={t.id}
                  className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <SmartImage
                    src={t.avatar}
                    alt=""
                    fallbackInitials={initials(t.name)}
                    w={80}
                    h={80}
                    crop="fill"
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{t.name}</h3>
                    {t.role && <p className="text-xs text-[var(--color-muted)]">{t.role}</p>}
                    {t.content && (
                      <p className="mt-1 line-clamp-1 text-sm text-[var(--color-muted)]">"{t.content}"</p>
                    )}
                  </div>
                  <Badge variant="warning" className="shrink-0">
                    {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                    ))}
                  </Badge>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(t)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(t)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <TestimonialModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function TestimonialModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    role: initial?.role || '',
    content: initial?.content || '',
    rating: initial?.rating ?? 5,
    avatar: initial?.avatar || '',
    imagePublicId: initial?.imagePublicId || '',
  })
  useEffect(() => {
    if (initial) {
      setForm({
        name: initial.name || '',
        role: initial.role || '',
        content: initial.content || '',
        rating: initial.rating ?? 5,
        avatar: initial.avatar || '',
        imagePublicId: initial.imagePublicId || '',
      })
    }
  }, [initial?.id])
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({ avatar: it.url, imagePublicId: it.publicId || '' })
    } else {
      update({ avatar: '', imagePublicId: '' })
    }
  }
  const fileUploadValue = form.avatar
    ? [{ id: form.imagePublicId || 'existing', name: 'Avatar', url: form.avatar, publicId: form.imagePublicId, mime: 'image/*', size: 0 }]
    : []

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      notify.error('Vui lòng nhập tên.')
      return
    }
    const body = {
      ...form,
      rating: Number(form.rating) || 5,
      role: form.role?.trim() || null,
      content: form.content?.trim() || null,
      avatar: form.avatar?.trim() || null,
      imagePublicId: form.imagePublicId?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm cảm nhận.' : 'Đã cập nhật cảm nhận.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được cảm nhận.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm cảm nhận' : 'Sửa cảm nhận'}</DialogTitle>
          <DialogDescription>Tên, nội dung và đánh giá 1-5 sao.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="n">Tên *</Label>
            <Input id="n" value={form.name} onChange={(e) => update({ name: e.target.value })} required maxLength={255} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="r">Vai trò / Chức danh</Label>
            <Input id="r" value={form.role} onChange={(e) => update({ role: e.target.value })} maxLength={255} placeholder="VD: Bệnh nhân trầm cảm" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="c">Nội dung</Label>
            <Textarea id="c" rows={3} value={form.content} onChange={(e) => update({ content: e.target.value })} maxLength={4000} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rt">Đánh giá (1-5)</Label>
            <Input id="rt" type="number" min={1} max={5} value={form.rating} onChange={(e) => update({ rating: e.target.value })} />
          </div>
          <FileUpload
            scope="avatars"
            scopeId={initial?.id || 'new'}
            kind="image"
            label="Avatar"
            hint="Tải lên Cloudinary. Vuông 400x400."
            maxSizeMb={5}
            multiple={false}
            value={fileUploadValue}
            onChange={handleImageUpload}
          />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Huỷ</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{isNew ? 'Thêm' : 'Lưu'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
