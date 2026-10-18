import { Edit, Loader2, Plus, Trash2 } from 'lucide-react'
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
 * @file AdminCoursesMarketingPage — editorial redesign (Phase 5B).
 *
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
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS Landing"
          title="Quản lý"
          em="khoá học"
          description="Các khoá học hiển thị trên landing page."
        />
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-4 w-4" />
          Thêm khoá học
        </button>
      </div>

      <EditorialSection
        eyebrow="Một."
        title="Danh sách khoá học"
        meta={`${items.length} khoá học`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy khoá học." />
        ) : items.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có khoá học nào. Bấm 'Thêm khoá học' để bắt đầu."
          />
        ) : (
          <EditorialRowList stagger={140} increment={50}>
            {items.map((c) => (
              <EditorialRow key={c.id}>
                <div className="flex items-center gap-4">
                  <SmartImage
                    src={c.image}
                    alt={c.title}
                    fallbackInitials={initials(c.title)}
                    w={120}
                    h={80}
                    crop="fill"
                    className="h-12 w-16 shrink-0 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {c.title}
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-[12px] text-slate-500">
                      {c.subtitle || c.description || '—'}
                    </p>
                    <div className="mt-1 flex gap-1">
                      {c.category && <Badge variant="brand" className="text-[10px]">{c.category}</Badge>}
                      {c.level && <Badge variant="outline" className="text-[10px]">{c.level}</Badge>}
                      {c.featured && <Badge variant="warning" className="text-[10px]">Nổi bật</Badge>}
                    </div>
                  </div>
                  <div className="hidden text-right sm:block">
                    <div className="text-[14px] font-medium tabular-nums text-brand-700">
                      {c.price ? `${c.price.toLocaleString('vi-VN')}đ` : 'Miễn phí'}
                    </div>
                    {c.duration && (
                      <div className="text-[10px] text-slate-400">{c.duration}</div>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setEditing(c)}
                      aria-label="Sửa"
                      className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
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
        <CourseModal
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

function CourseModal({ initial, onClose, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState(() => ({
    title: initial?.title || '',
    subtitle: initial?.subtitle || '',
    description: initial?.description || '',
    image: initial?.image || '',
    imagePublicId: initial?.imagePublicId || '',
    imageName: initial?.imageName || '',
    imageSize: initial?.imageSize || 0,
    imageWidth: initial?.imageWidth || null,
    imageHeight: initial?.imageHeight || null,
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
  const update = (p) => setForm((f) => ({ ...f, ...p }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({
        image: it.url,
        imagePublicId: it.publicId || '',
        imageName: it.name,
        imageSize: it.size,
        imageWidth: it.width,
        imageHeight: it.height,
      })
    } else {
      update({
        image: '',
        imagePublicId: '',
        imageName: '',
        imageSize: 0,
        imageWidth: null,
        imageHeight: null,
      })
    }
  }
  // Lưu tên gốc + size + dimensions vào value để hiển thị trong FileUpload
  // (tránh hardcode "Ảnh bìa", 0 B, 0×0 như trước).
  const fileUploadValue = form.image
    ? [
        {
          id: form.imagePublicId || 'existing',
          name: form.imageName || 'Ảnh bìa',
          url: form.image,
          publicId: form.imagePublicId,
          mime: 'image/*',
          size: form.imageSize || 0,
          width: form.imageWidth,
          height: form.imageHeight,
        },
      ]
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
                hint="1200x800 hoặc tỉ lệ 3:2. Hỗ trợ kéo thả để cắt."
                maxSizeMb={10}
                multiple={false}
                cropAspect={3 / 2}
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