import { Edit, Loader2, Plus, Star, Trash2 } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
  Input,
  Label,
  Textarea,
} from '@/components/ui'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

/**
 * @file AdminTestimonialsPage — editorial redesign (Phase 5B).
 *
 * CRUD lời chứng thực hiển thị trên landing.
 */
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
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="cảm nhận"
          description="Lời chứng thực hiển thị trên landing."
        />
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-4 w-4" />
          Thêm cảm nhận
        </button>
      </div>

      <EditorialSection
        eyebrow="Một."
        title="Danh sách cảm nhận"
        meta={`${items.length} cảm nhận`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy cảm nhận." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có cảm nhận nào. Bấm 'Thêm cảm nhận' để bắt đầu."
          />
        ) : (
          <EditorialRowList stagger={140} increment={50} scroll="Danh sách cảm nhận">
            {items.map((t) => (
              <EditorialRow key={t.id}>
                <div className="flex items-center gap-4">
                  <SmartImage
                    src={t.avatar}
                    alt=""
                    fallbackInitials={initials(t.name)}
                    w={80}
                    h={80}
                    crop="fill"
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {t.name}
                    </div>
                    {t.role && (
                      <div className="text-[11px] text-slate-500">{t.role}</div>
                    )}
                    {t.content && (
                      <p className="mt-1 line-clamp-1 text-[12px] text-slate-500">
                        "{t.content}"
                      </p>
                    )}
                  </div>
                  <Badge variant="warning" className="shrink-0">
                    {Array.from({ length: t.rating ?? 5 }).map((_, i) => (
                      <Star key={i} className="h-3 w-3 fill-amber-400 text-amber-400" />
                    ))}
                  </Badge>
                  <div className="flex shrink-0 items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setEditing(t)}
                      aria-label="Sửa"
                      className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      aria-label="Xoá"
                      className="group inline-flex items-center gap-1 border-b border-rose-300 pb-0.5 text-[13px] font-medium text-rose-600 transition hover:border-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xoá
                    </button>
                  </div>
                </div>
              </EditorialRow>
            ))}
          </EditorialRowList>
        )}
      </EditorialSection>

      {editing && (
        <TestimonialModal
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

function TestimonialModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState({
    name: initial?.name || '',
    role: initial?.role || '',
    content: initial?.content || '',
    rating: initial?.rating ?? 5,
    avatar: initial?.avatar || '',
    imagePublicId: initial?.imagePublicId || '',
    imageName: initial?.imageName || '',
    imageSize: initial?.imageSize || 0,
    imageWidth: initial?.imageWidth || null,
    imageHeight: initial?.imageHeight || null,
  })
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({
        avatar: it.url,
        imagePublicId: it.publicId || '',
        imageName: it.name,
        imageSize: it.size,
        imageWidth: it.width,
        imageHeight: it.height,
      })
    } else {
      update({
        avatar: '',
        imagePublicId: '',
        imageName: '',
        imageSize: 0,
        imageWidth: null,
        imageHeight: null,
      })
    }
  }
  const fileUploadValue = form.avatar
    ? [{
        id: form.imagePublicId || 'existing',
        name: form.imageName || 'Avatar',
        url: form.avatar,
        publicId: form.imagePublicId,
        mime: 'image/*',
        size: form.imageSize || 0,
        width: form.imageWidth,
        height: form.imageHeight,
      }]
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
            hint="Ảnh vuông 1:1. Hỗ trợ kéo thả để cắt."
            maxSizeMb={5}
            multiple={false}
            cropAspect={1}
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