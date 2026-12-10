import { Eye, Loader2, Wand2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import {
  ARTICLE_CATEGORIES,
  buildReadTimeOptions,
  buildSlugOptions,
  estimateReadTime,
  slugify,
} from '../domain/articleContent'

import { ArticlePreviewDialog } from './ArticlePreviewDialog'
import { RichTextEditor } from './editor/RichTextEditor'

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from '@/components/ui'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { ContextAssistant } from '@/features/ai/ui/ContextAssistant'

/** Radix Select cannot use '' as an item value. */
const NO_AUTHOR = '__none__'
/** Server limit for the HTML body (contentAdmin.routes.ts ARTICLE_BODY_MAX). */
const BODY_HTML_MAX = 200_000
/** Visible-text limit shown in the editor footer. */
const BODY_TEXT_MAX = 50_000

function initialForm(initial) {
  return {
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
  }
}

function coverItems(form) {
  if (!form.image) return []
  return [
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
}

/**
 * Create/edit article dialog.
 *
 * @param {object} props
 * @param {object|null} props.initial - article being edited, null when creating
 * @param {string[]} props.counselorAuthors - names of counselors (author presets)
 * @param {string[]} props.knownAuthors - authors already used in other articles
 * @param {string[]} props.takenSlugs - slugs used by other articles
 */
export function ArticleEditorModal({
  initial,
  counselorAuthors = [],
  knownAuthors = [],
  takenSlugs = [],
  onClose,
  onSaved,
  createMut,
  updateMut,
}) {
  const isNew = !initial
  const [form, setForm] = useState(() => initialForm(initial))
  // New articles follow the title until the admin picks a slug explicitly.
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug))
  const [previewOpen, setPreviewOpen] = useState(false)

  const update = (patch) => setForm((f) => ({ ...f, ...patch }))
  const busy = createMut.isPending || updateMut.isPending

  const handleTitle = (title) => update(slugTouched ? { title } : { title, slug: slugify(title) })

  const taken = useMemo(() => new Set(takenSlugs), [takenSlugs])
  const slugOptions = buildSlugOptions({
    title: form.title,
    category: form.category,
    year: new Date().getFullYear(),
    current: form.slug,
  })
  const readTimeOptions = buildReadTimeOptions(form.readTime)
  const suggestedReadTime = estimateReadTime(form.body)

  const otherAuthors = [...new Set([...knownAuthors, form.author].filter(Boolean))]
    .filter((a) => !counselorAuthors.includes(a))
    .sort((a, b) => a.localeCompare(b, 'vi'))

  const handleImageUpload = (items) => {
    const it = items[0]
    update(
      it
        ? {
            image: it.url,
            imagePublicId: it.publicId || '',
            imageName: it.name,
            imageSize: it.size,
            imageWidth: it.width,
            imageHeight: it.height,
          }
        : {
            image: '',
            imagePublicId: '',
            imageName: '',
            imageSize: 0,
            imageWidth: null,
            imageHeight: null,
          },
    )
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      notify.error('Vui lòng nhập tiêu đề.')
      return
    }
    if (form.slug && taken.has(form.slug)) {
      notify.error('Slug này đã được bài viết khác sử dụng.')
      return
    }
    if (form.body.length > BODY_HTML_MAX) {
      notify.error('Nội dung quá dài. Hãy rút gọn hoặc tách thành nhiều bài.')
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

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{isNew ? 'Tạo bài viết mới' : 'Sửa bài viết'}</DialogTitle>
          <DialogDescription>
            Soạn nội dung như trên Word. Bấm “Xem trước” để xem bài hiển thị ra sao.
          </DialogDescription>
        </DialogHeader>

        <details className="rounded-lg border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Hỗ trợ soạn bài viết với AI
          </summary>
          <ContextAssistant
            capability="content"
            title="Bản nháp nội dung bài viết"
            allowSharedText
            onAccept={(text) =>
              update({
                body: `<p>${text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '</p><p>')}</p>`,
                published: false,
              })
            }
          />
        </details>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="title" required>
                Tiêu đề
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => handleTitle(e.target.value)}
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
                  {ARTICLE_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="readTime">Thời gian đọc</Label>
                <Button
                  variant="link"
                  onClick={() => update({ readTime: suggestedReadTime })}
                  className="h-auto gap-1 p-0 text-[11px] font-medium text-brand-700 hover:underline"
                >
                  <Wand2 className="h-3 w-3" aria-hidden="true" /> Ước tính: {suggestedReadTime}{' '}
                  phút
                </Button>
              </div>
              <Select
                value={String(form.readTime)}
                onValueChange={(v) => update({ readTime: Number(v) })}
              >
                <SelectTrigger id="readTime">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {readTimeOptions.map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {m} phút
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="author">Tác giả</Label>
              <Select
                value={form.author || NO_AUTHOR}
                onValueChange={(v) => update({ author: v === NO_AUTHOR ? '' : v })}
              >
                <SelectTrigger id="author">
                  <SelectValue placeholder="Chọn tác giả" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_AUTHOR}>Không ghi tác giả</SelectItem>
                  {counselorAuthors.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Tham vấn viên</SelectLabel>
                      {counselorAuthors.map((a) => (
                        <SelectItem key={a} value={a}>
                          {a}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                  {otherAuthors.length > 0 && (
                    <SelectGroup>
                      <SelectLabel>Tác giả bài viết trước</SelectLabel>
                      {otherAuthors.map((a) => (
                        <SelectItem key={a} value={a}>
                          {a}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="slug">Đường dẫn (slug)</Label>
              <Select
                value={form.slug || undefined}
                onValueChange={(v) => {
                  setSlugTouched(true)
                  update({ slug: v })
                }}
                disabled={slugOptions.length === 0}
              >
                <SelectTrigger id="slug">
                  <SelectValue placeholder="Nhập tiêu đề để tạo slug" />
                </SelectTrigger>
                <SelectContent>
                  {slugOptions.map((s) => (
                    <SelectItem key={s} value={s} disabled={taken.has(s)}>
                      /{s}
                      {taken.has(s) ? ' (đã dùng)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              <Label htmlFor="body">Nội dung</Label>
              <RichTextEditor
                id="body"
                value={form.body}
                onChange={(html) => update({ body: html })}
                maxLength={BODY_TEXT_MAX}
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
                value={coverItems(form)}
                onChange={handleImageUpload}
              />
            </div>

            <div className="flex items-center justify-between gap-3 sm:col-span-2">
              <Label htmlFor="article-published" className="text-sm font-normal">
                Đã xuất bản (hiển thị trên trang công khai)
              </Label>
              <Switch
                id="article-published"
                checked={form.published}
                onCheckedChange={(v) => update({ published: v })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="tinted"
              onClick={() => setPreviewOpen(true)}
              disabled={!form.title.trim()}
            >
              <Eye className="h-4 w-4" /> Xem trước
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
                Huỷ
              </Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                {isNew ? 'Tạo bài viết' : 'Lưu thay đổi'}
              </Button>
            </div>
          </DialogFooter>
        </form>

        {previewOpen && (
          <ArticlePreviewDialog article={form} onClose={() => setPreviewOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  )
}
