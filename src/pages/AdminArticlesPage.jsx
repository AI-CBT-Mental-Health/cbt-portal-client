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
  SectionHeading,
  Textarea,
} from '@/components/ui'
import { SmartImage } from '@/core/uploads/SmartImage'
import { FileUpload } from '@/components/ui/file-upload'
import { initials } from '@/core/format/initials'
import { notify } from '@/components/ui/notify'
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
 * Trang CRUD bài viết — dùng cho admin/supervisor.
 *
 * Flow:
 *  - List lấy từ `useAllArticles` (gồm cả bản nháp).
 *  - Click "Sửa" / "Tạo bài viết" → mở modal với form đầy đủ.
 *  - Upload ảnh qua `<FileUpload scope="content">` → BE upload lên Cloudinary
 *    → nhận về `{ publicId, secureUrl }` → set vào state form.
 *  - Submit → mutation gọi `/content-admin/articles` (POST/PUT).
 *  - Xoá → DELETE, BE soft-delete qua `deleted_at`.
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
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div className="cbt-section-heading flex-1" data-divider="true">
          <h6>CMS</h6>
          <h4>Quản lý <em>bài viết</em></h4>
          <p>Tạo, sửa, xuất bản các bài viết trong thư viện.</p>
        </div>
        <Button onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" /> Tạo bài viết
        </Button>
      </div>

      <Card>
        <CardContent className="p-6">
          {isLoading ? (
            <p className="flex items-center gap-2 text-sm text-[var(--color-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
            </p>
          ) : articles.length === 0 ? (
            <p className="text-center text-sm text-[var(--color-muted)]">Chưa có bài viết nào.</p>
          ) : (
            <div className="cbt-stagger space-y-2">
              {articles.map((a) => (
                <div
                  key={a.id}
                  className="group flex items-center gap-4 rounded-lg border border-[var(--color-border)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-sm"
                >
                  <SmartImage
                    src={a.image}
                    alt=""
                    fallbackInitials={initials(a.title)}
                    w={100}
                    h={100}
                    crop="fill"
                    className="h-14 w-14 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-semibold">{a.title}</h3>
                    <p className="mt-0.5 text-xs text-[var(--color-muted)]">
                      {a.author || '—'} · {a.category} · {a.readTime} phút
                    </p>
                  </div>
                  <Badge variant={a.published ? 'success' : 'warning'}>
                    {a.published ? 'Đã xuất bản' : 'Bản nháp'}
                  </Badge>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Sửa"
                      onClick={() => setEditing(a)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Xoá"
                      onClick={() => handleDelete(a)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {editing && (
        <ArticleModal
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
  }))

  // Khi initial thay đổi (parent mo 1 article khac) → reset form.
  useEffect(() => {
    if (initial) {
      setForm({
        title: initial.title || '',
        category: initial.category || 'CBT',
        author: initial.author || '',
        readTime: initial.readTime || 5,
        excerpt: initial.excerpt || '',
        body: initial.body || '',
        slug: initial.slug || '',
        published: initial.published ?? true,
        image: initial.image || '',
        imagePublicId: initial.imagePublicId || '',
      })
    }
  }, [initial?.id])

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))
  const busy = createMut.isPending || updateMut.isPending

  const handleImageUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      update({ image: it.url, imagePublicId: it.publicId || '' })
    } else {
      update({ image: '', imagePublicId: '' })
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
      // Bo string rong → null de Zod nullable optional chap nhan.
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
          name: 'Ảnh bài viết',
          url: form.image,
          publicId: form.imagePublicId,
          mime: 'image/*',
          size: 0,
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
              <select
                id="category"
                value={form.category}
                onChange={(e) => update({ category: e.target.value })}
                className="flex h-10 w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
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
                hint="Tải lên Cloudinary. Tối đa 10MB. Định dạng: JPG, PNG, WebP, GIF, SVG."
                maxSizeMb={10}
                multiple={false}
                value={fileUploadValue}
                onChange={handleImageUpload}
              />
            </div>

            <label className="flex items-center gap-2 sm:col-span-2">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => update({ published: e.target.checked })}
                className="h-4 w-4 rounded border-[var(--color-border)]"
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
