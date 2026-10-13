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
import { FileUpload } from '@/components/ui/file-upload'
import { SmartImage } from '@/core/uploads/SmartImage'
import { initials } from '@/core/format/initials'
import { notify } from '@/components/ui/notify'
import { useContentAdmin } from '@/features/content/data/useContentAdmin'

/**
 * Trang admin cho bang `courses` (khoa hoc ban tren landing page).
 *
 * Note: BE con 1 bang `curricula` (treatment outline template, scope=template)
 * do AdminCoursesPage hien tai quan ly. File nay chi quan ly `courses` marketing
 * (image, price, level, outcomes...) hien thi o tab "Khoa hoc" landing.
 */
export function AdminCoursesMarketingPage() {
  const { useList, useCreate, useUpdate, useRemove } = useContentAdmin('courses')
  const { data: items = [], isLoading } = useList()
  const createMut = useCreate()
  const updateMut = useUpdate()
  const deleteMut = useRemove()
  const [editing, setEditing] = useState(null)

  const handleDelete = async (c) => {
    if (!window.confirm(`Xoá khoá học "${c.title}"?`)) return
    try {
      await deleteMut.mutateAsync({ id: c.id })
      notify.success('Đã xoá khoá học.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được khoá học.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS Landing</h6>
          <h4>Quản lý <em>khoá học</em></h4>
          <p>Các khoá học hiển thị trên landing page.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Thêm khoá học
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : items.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có khoá học nào.</p>
          ) : (
            <ul className="cbt-stagger space-y-2">
              {items.map((c) => (
                <li
                  key={c.id}
                  className="group flex items-center gap-3 rounded-lg border border-[var(--color-border)] p-3 transition-all hover:border-brand-300 hover:shadow-sm"
                >
                  <SmartImage
                    src={c.image}
                    alt={c.title}
                    fallbackInitials={initials(c.title)}
                    w={120}
                    h={80}
                    crop="fill"
                    className="h-14 w-20 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{c.title}</h3>
                    <p className="mt-0.5 line-clamp-1 text-xs text-[var(--color-muted)]">
                      {c.subtitle || c.description || '—'}
                    </p>
                    <div className="mt-1 flex gap-1">
                      {c.category && <Badge variant="brand" className="text-[10px]">{c.category}</Badge>}
                      {c.level && <Badge variant="outline" className="text-[10px]">{c.level}</Badge>}
                      {c.featured && <Badge variant="warning" className="text-[10px]">Nổi bật</Badge>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-semibold text-brand-700">
                      {c.price ? `${c.price.toLocaleString('vi-VN')}đ` : 'Miễn phí'}
                    </div>
                    {c.duration && <div className="text-[10px] text-[var(--color-muted)]">{c.duration}</div>}
                  </div>
                  <Button variant="ghost" size="icon" onClick={() => setEditing(c)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(c)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {editing && (
        <CourseModal
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

function CourseModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState(() => ({
    title: initial?.title || '',
    subtitle: initial?.subtitle || '',
    description: initial?.description || '',
    image: initial?.image || '',
    imagePublicId: initial?.imagePublicId || '',
    price: initial?.price ?? 0,
    priceLabel: initial?.priceLabel || '',
    originalPrice: initial?.originalPrice || '',
    category: initial?.category || '',
    level: initial?.level || '',
    duration: initial?.duration || '',
    sessions: initial?.sessions ?? null,
    outcomes: Array.isArray(initial?.outcomes) ? initial.outcomes.join('\n') : '',
    certificate: initial?.certificate ?? false,
    featured: initial?.featured ?? false,
    counselorId: initial?.counselorId || '',
  }))
  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title || '',
        subtitle: initial.subtitle || '',
        description: initial.description || '',
        image: initial.image || '',
        imagePublicId: initial.imagePublicId || '',
        price: initial.price ?? 0,
        priceLabel: initial.priceLabel || '',
        originalPrice: initial.originalPrice || '',
        category: initial.category || '',
        level: initial.level || '',
        duration: initial.duration || '',
        sessions: initial.sessions ?? null,
        outcomes: Array.isArray(initial.outcomes) ? initial.outcomes.join('\n') : '',
        certificate: initial.certificate ?? false,
        featured: initial.featured ?? false,
        counselorId: initial.counselorId || '',
      })
    }
  }, [initial?.id])
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({ image: it.url, imagePublicId: it.publicId || '' })
    } else {
      update({ image: '', imagePublicId: '' })
    }
  }
  const fileUploadValue = form.image
    ? [{ id: form.imagePublicId || 'existing', name: 'Ảnh bìa', url: form.image, publicId: form.imagePublicId, mime: 'image/*', size: 0 }]
    : []

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify.error('Vui lòng nhập tiêu đề.')
      return
    }
    const body = {
      title: form.title.trim(),
      subtitle: form.subtitle?.trim() || null,
      description: form.description?.trim() || null,
      image: form.image?.trim() || null,
      imagePublicId: form.imagePublicId?.trim() || null,
      price: Number(form.price) || 0,
      priceLabel: form.priceLabel?.trim() || null,
      originalPrice: form.originalPrice?.trim() || null,
      category: form.category?.trim() || null,
      level: form.level?.trim() || null,
      duration: form.duration?.trim() || null,
      sessions: form.sessions ? Number(form.sessions) : null,
      outcomes: form.outcomes
        ? form.outcomes.split('\n').map((s) => s.trim()).filter(Boolean)
        : null,
      certificate: !!form.certificate,
      featured: !!form.featured,
      counselorId: form.counselorId?.trim() || null,
    }
    try {
      if (isNew) await createMut.mutateAsync(body)
      else await updateMut.mutateAsync({ id: initial.id, ...body })
      notify.success(isNew ? 'Đã thêm khoá học.' : 'Đã cập nhật khoá học.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được khoá học.')
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Thêm khoá học' : 'Sửa khoá học'}</DialogTitle>
          <DialogDescription>Thông tin hiển thị trên landing tab "Khoá học".</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="t">Tiêu đề *</Label>
              <Input id="t" value={form.title} onChange={(e) => update({ title: e.target.value })} required maxLength={500} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="sub">Phụ đề</Label>
              <Input id="sub" value={form.subtitle} onChange={(e) => update({ subtitle: e.target.value })} maxLength={500} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat">Danh mục</Label>
              <Input id="cat" value={form.category} onChange={(e) => update({ category: e.target.value })} maxLength={100} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lv">Trình độ</Label>
              <Input id="lv" value={form.level} onChange={(e) => update({ level: e.target.value })} maxLength={100} placeholder="Cơ bản, Nâng cao..." />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pr">Giá (VND)</Label>
              <Input id="pr" type="number" min={0} value={form.price} onChange={(e) => update({ price: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="prl">Nhãn giá</Label>
              <Input id="prl" value={form.priceLabel} onChange={(e) => update({ priceLabel: e.target.value })} maxLength={100} placeholder="VD: 1.200.000đ" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dur">Thời lượng</Label>
              <Input id="dur" value={form.duration} onChange={(e) => update({ duration: e.target.value })} maxLength={100} placeholder="8 tuần" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ses">Số buổi</Label>
              <Input id="ses" type="number" min={0} value={form.sessions || ''} onChange={(e) => update({ sessions: e.target.value })} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="desc">Mô tả</Label>
              <Textarea id="desc" rows={3} value={form.description} onChange={(e) => update({ description: e.target.value })} maxLength={4000} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="out">Kết quả đạt được (mỗi dòng 1 mục)</Label>
              <Textarea id="out" rows={3} value={form.outcomes} onChange={(e) => update({ outcomes: e.target.value })} placeholder="Hiểu về CBT&#10;Áp dụng được kỹ thuật..." />
            </div>
            <div className="sm:col-span-2">
              <FileUpload
                scope="content"
                scopeId={initial?.id || 'new'}
                kind="image"
                label="Ảnh bìa"
                hint="1200x800 hoặc tỉ lệ 3:2."
                maxSizeMb={10}
                multiple={false}
                value={fileUploadValue}
                onChange={handleImageUpload}
              />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.certificate} onChange={(e) => update({ certificate: e.target.checked })} className="h-4 w-4" />
              <span className="text-sm">Cấp chứng chỉ</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.featured} onChange={(e) => update({ featured: e.target.checked })} className="h-4 w-4" />
              <span className="text-sm">Khoá học nổi bật</span>
            </label>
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
