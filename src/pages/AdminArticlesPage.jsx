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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from '@/components/ui'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { initials } from '@/core/format/initials'
import { SmartImage } from '@/core/uploads/SmartImage'
import {
  useAllArticles,
  useCreateArticle,
  useDeleteArticle,
  useUpdateArticle,
} from '@/features/articles/data/useArticles'

const CATEGORY_OPTIONS = [
  'CBT',
  'Trầm cảm',
  'Lo âu',
  'Mất ngủ',
  'Căng thẳng',
  'Mindfulness',
  'Tuổi teen',
  'Sau sinh',
  'Hỗ trợ gia đình',
  'Cộng đồng',
  'Khủng hoảng',
]

/**
 * @file AdminArticlesPage — editorial redesign (Phase 5B).
 *
 * Trang CRUD bài viết — dùng cho admin/supervisor.
 *
 * Thay đổi:
 *  - cbt-section-heading + Plus button riêng → EditorialHero với CTA inline-link.
 *  - List trong Card với border rounded-lg + hover shadow → EditorialRowList divide-y.
 *  - Badge status pill → chip inline editorial.
 *  - Edit/Trash button variant="ghost" → underline inline-link (đồng bộ).
 *
 * Flow: list → click Sửa / Tạo → mở modal với form đầy đủ.
 */
export function AdminArticlesPage() {
  const { data: articles = [], isLoading } = useAllArticles()
  const createMut = useCreateArticle()
  const updateMut = useUpdateArticle()
  const deleteMut = useDeleteArticle()

  const [editing, setEditing] = useState(null) // null | 'new' | article

  const handleDelete = async (a) => {
    if (!window.confirm(`Xoá bài viết "${a.title}"?\n\nBài sẽ bị ẩn khỏi trang công khai.`)) {
      return
    }
    try {
      await deleteMut.mutateAsync({ id: a.id })
      notify.success('Đã xoá bài viết.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được bài viết.')
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="bài viết"
          description="Tạo, sửa, xuất bản các bài viết trong thư viện."
        />
        <button
          type="button"
          onClick={() => setEditing('new')}
          className="group inline-flex items-center gap-1.5 border-b border-slate-900 pb-0.5 text-[14px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
        >
          <Plus className="h-4 w-4" />
          Tạo bài viết
        </button>
      </div>

      <EditorialSection
        eyebrow="Một."
        title="Danh sách bài viết"
        meta={`${articles.length} bài`}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy bài viết." />
        ) : articles.length === 0 ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có bài viết nào. Bấm 'Tạo bài viết' để thêm."
          />
        ) : (
          <EditorialRowList stagger={140} increment={50} scroll="Danh sách bài viết">
            {articles.map((a) => (
              <EditorialRow key={a.id}>
                <div className="flex items-center gap-4">
                  <SmartImage
                    src={a.image}
                    alt=""
                    fallbackInitials={initials(a.title)}
                    w={100}
                    h={100}
                    crop="fill"
                    className="h-12 w-12 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className="truncate text-[15px] font-medium text-slate-900"
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      {a.title}
                    </div>
                    <div className="mt-0.5 text-[12px] text-slate-500">
                      {a.author || '—'} · {a.category} · {a.readTime} phút
                    </div>
                  </div>
                  <Badge
                    variant={a.published ? 'success' : 'warning'}
                    className="shrink-0 text-[10px]"
                  >
                    {a.published ? 'Đã xuất bản' : 'Bản nháp'}
                  </Badge>
                  <div className="flex shrink-0 items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setEditing(a)}
                      aria-label="Sửa"
                      className="group inline-flex items-center gap-1 border-b border-slate-900 pb-0.5 text-[13px] font-medium text-slate-900 transition hover:border-brand-600 hover:text-brand-700"
                    >
                      <Edit className="h-3.5 w-3.5" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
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
        <ArticleModal
          key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => setEditing(null)}
          createMut={createMut}
          updateMut={updateMut}
        />
      )}
    </div>
  )
}

/** Modal form tạo/sửa bài viết. */
function ArticleModal({ initial, onClose, onSaved, createMut, updateMut }) {
  const isNew = !initial
  const [form, setForm] = useState(() => ({
    title: initial?.title || '',
    category: initial?.category || 'CBT',
    author: initial?.author || '',
    readTime: initial?.readTime || 5,
    excerpt: initial?.excerpt || '',
    body: initial?.body || '',
    slug: initial?.slug || '',
    published: initial?.published ?? true,
    image: initial?.image || '',
    imagePublicId: initial?.imagePublicId || '',
    imageName: initial?.imageName || '',
    imageSize: initial?.imageSize || 0,
    imageWidth: initial?.imageWidth || null,
    imageHeight: initial?.imageHeight || null,
  }))

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))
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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify.error('Vui lòng nhập tiêu đề.')
      return
    }
    const body = {
      ...form,
      readTime: Number(form.readTime) || 5,
      author: form.author?.trim() || null,
      excerpt: form.excerpt?.trim() || null,
      body: form.body || null,
      slug: form.slug?.trim() || null,
      image: form.image?.trim() || null,
      imagePublicId: form.imagePublicId?.trim() || null,
    }
    try {
      if (isNew) {
        await createMut.mutateAsync(body)
        notify.success('Đã tạo bài viết.')
      } else {
        await updateMut.mutateAsync({ id: initial.id, ...body })
        notify.success('Đã cập nhật bài viết.')
      }
      onSaved?.()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được bài viết.')
    }
  }

  // Trang thai FileUpload: chuyen image URL thanh 1 item controlled.
  const fileUploadValue = form.image
    ? [
        {
          id: form.imagePublicId || 'existing',
          name: form.imageName || 'Ảnh bài viết',
          url: form.image,
          publicId: form.imagePublicId,
          mime: 'image/*',
          size: form.imageSize || 0,
          width: form.imageWidth,
          height: form.imageHeight,
        },
      ]
    : []

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Tạo bài viết mới' : 'Sửa bài viết'}</DialogTitle>
          <DialogDescription>
            Tiêu đề, danh mục và ảnh bìa. Nội dung hỗ trợ HTML cơ bản.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="title">Tiêu đề *</Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                maxLength={500}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category">Danh mục</Label>
              <Select value={form.category} onValueChange={(v) => update({ category: v })}>
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORY_OPTIONS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="readTime">Thời gian đọc (phút)</Label>
              <Input
                id="readTime"
                type="number"
                min={1}
                max={120}
                value={form.readTime}
                onChange={(e) => update({ readTime: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="author">Tác giả</Label>
              <Input
                id="author"
                value={form.author}
                onChange={(e) => update({ author: e.target.value })}
                maxLength={255}
                placeholder="VD: TS. Trần Thanh Hà"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slug">Slug (tuỳ chọn)</Label>
              <Input
                id="slug"
                value={form.slug}
                onChange={(e) => update({ slug: e.target.value })}
                maxLength={300}
                placeholder="tu-tao-url-than-thien"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="excerpt">Tóm tắt</Label>
              <Textarea
                id="excerpt"
                value={form.excerpt}
                onChange={(e) => update({ excerpt: e.target.value })}
                maxLength={2000}
                rows={2}
                placeholder="Mô tả ngắn hiển thị trong danh sách"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="body">
                Nội dung ({form.body.length}/20.000 ký tự)
              </Label>
              <Textarea
                id="body"
                value={form.body}
                onChange={(e) => update({ body: e.target.value.slice(0, 20_000) })}
                maxLength={20_000}
                rows={10}
                className="font-mono text-sm"
                placeholder="<p>Nội dung HTML...</p>"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <FileUpload
                scope="content"
                scopeId={initial?.id || 'new'}
                kind="image"
                label="Ảnh bìa"
                hint="Hero image 16:9. Hỗ trợ kéo thả để cắt."
                maxSizeMb={10}
                multiple={false}
                cropAspect={16 / 9}
                value={fileUploadValue}
                onChange={handleImageUpload}
              />
            </div>

            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => update({ published: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              <span className="text-sm">Đã xuất bản (hiển thị trên trang công khai)</span>
            </label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Huỷ
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {isNew ? 'Tạo bài viết' : 'Lưu thay đổi'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}