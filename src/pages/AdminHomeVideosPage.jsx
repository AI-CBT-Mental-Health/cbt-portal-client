import { Edit, Loader2, Trash2, Upload, Video as VideoIcon } from 'lucide-react'
import { useState } from 'react'

import {
  Badge,
  Button,
  ConfirmDialog,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Switch,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import {
  EditorialEmpty,
  EditorialHero,
  EditorialRow,
  EditorialRowList,
  EditorialSection,
} from '@/components/ui/editorial'
import { FileUpload } from '@/components/ui/file-upload'
import { notify } from '@/components/ui/notify'
import { SmartImage } from '@/core/uploads/SmartImage'
import {
  useHomeVideoAdminCurrent,
  useHomeVideoAdminRemove,
  useHomeVideoAdminUpsert,
} from '@/features/home/data/useHomeVideoAdmin'

/**
 * @file AdminHomeVideosPage — quản lý video giới thiệu trên landing.
 *
 * Video hiển thị ở `VideoPlayer` (HomePage). Tối đa 1 video đang published —
 * upsert theo `id` (auto-fill nếu đã có row, hoặc tạo mới).
 *
 * 3 provider:
 *  - 'upload'  → admin upload file mp4/webm qua FileUpload (Cloudinary) +
 *                upload 1 poster riêng (Cloudinary image).
 *  - 'youtube' → admin paste URL YouTube. Server tự convert sang embed URL +
 *                lấy thumbnail mặc định từ img.youtube.com.
 *  - 'vimeo'   → admin paste URL Vimeo + upload poster riêng (Vimeo không
 *                cung cấp free thumbnail URL).
 *
 * Soft-delete: row hiện tại được đánh dấu `deleted_at`. Sau đó admin có thể
 * upsert lại để tạo row mới.
 */
export function AdminHomeVideosPage() {
  const { data: video, isLoading } = useHomeVideoAdminCurrent()
  const upsertMut = useHomeVideoAdminUpsert()
  const removeMut = useHomeVideoAdminRemove()
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  const handleDelete = async () => {
    try {
      await removeMut.mutateAsync()
      notify.success('Đã xoá video.')
    } catch (err) {
      notify.error(err?.message || 'Không xoá được video.')
    } finally {
      setConfirmingDelete(false)
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <EditorialHero
          eyebrow="CMS"
          title="Quản lý"
          em="video giới thiệu"
          description="Video hiển thị trên trang chủ. Tối đa 1 video đang xuất bản."
        />
        <div className="flex flex-wrap items-center gap-3">
          {video && (
            <Button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              disabled={removeMut.isPending}
              variant="destructive-tinted"
            >
              <Trash2 className="h-4 w-4" />
              Xoá video hiện tại
            </Button>
          )}
          <Button
            type="button"
            onClick={() => setEditing(true)}
            variant="brand"
            className="rounded-full"
          >
            <Edit className="h-4 w-4" />
            {video ? 'Sửa' : 'Thêm video'}
          </Button>
        </div>
      </div>

      <EditorialSection
        title="Video đang hiển thị"
        meta={video ? 'Đang xuất bản' : 'Chưa cấu hình'}
        animationDelay={120}
      >
        {isLoading ? (
          <EditorialEmpty eyebrow="Tải..." message="Đang lấy video." />
        ) : !video ? (
          <EditorialEmpty
            eyebrow="Mới."
            message="Chưa có video. Bấm 'Thêm video' để upload hoặc gán link YouTube/Vimeo."
          />
        ) : (
          <EditorialRowList stagger={140} increment={50} scroll="Danh sách video đang hiển thị">
            <EditorialRow key={video.id}>
              <div className="flex items-start gap-4">
                <SmartImage
                  src={video.poster}
                  alt=""
                  fallbackInitials="▶"
                  w={160}
                  h={90}
                  crop="fill"
                  className="h-20 w-32 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={video.published ? 'success' : 'warning'}>
                      {video.published ? 'Đã xuất bản' : 'Bản nháp'}
                    </Badge>
                    <Badge variant="outline" className="gap-1">
                      <ProviderIcon provider={video.provider} />
                      {video.provider}
                    </Badge>
                    {video.durationLabel && <Badge variant="outline">{video.durationLabel}</Badge>}
                  </div>
                  <div className="mt-2 truncate text-[15px] font-medium text-slate-900">
                    {video.title || '(không có tiêu đề)'}
                  </div>
                  <div className="mt-1 truncate text-[12px] text-slate-500">{video.src}</div>
                </div>
              </div>
            </EditorialRow>
          </EditorialRowList>
        )}
      </EditorialSection>

      {editing && (
        <HomeVideoModal initial={video} upsertMut={upsertMut} onClose={() => setEditing(false)} />
      )}

      <ConfirmDialog
        open={confirmingDelete}
        onCancel={() => setConfirmingDelete(false)}
        onConfirm={handleDelete}
        title="Xoá video giới thiệu"
        prompt={`Xoá ${video?.title || 'video hiện tại'}?`}
        hint="Video sẽ không còn hiển thị ở trang chủ. Bạn có thể tạo lại video này sau nếu cần."
        confirmLabel="Xoá video"
        pendingLabel="Đang xoá…"
        pending={removeMut.isPending}
        destructive
      />
    </div>
  )
}

function ProviderIcon({ provider }) {
  if (provider === 'youtube') return <VideoIcon className="h-3 w-3 text-red-600" />
  if (provider === 'upload') return <Upload className="h-3 w-3" />
  return null
}

function HomeVideoModal({ initial, upsertMut, onClose }) {
  // Provider mặc định: nếu đã có row → giữ provider cũ; nếu chưa → 'youtube'.
  const [provider, setProvider] = useState(initial?.provider || 'youtube')
  const [title, setTitle] = useState(initial?.title || '')
  const [durationLabel, setDurationLabel] = useState(initial?.durationLabel || '')
  const [src, setSrc] = useState(initial?.src || '')
  const [poster, setPoster] = useState(initial?.poster || '')
  const [posterPublicId, setPosterPublicId] = useState(initial?.posterPublicId || '')
  const [videoPublicId, setVideoPublicId] = useState(initial?.videoPublicId || '')
  const [published, setPublished] = useState(initial?.published ?? true)

  const busy = upsertMut.isPending

  const handlePosterUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      setPoster(it.url)
      setPosterPublicId(it.publicId || '')
    } else {
      setPoster('')
      setPosterPublicId('')
    }
  }

  const handleVideoUpload = (items) => {
    if (items.length > 0) {
      const it = items[0]
      setSrc(it.url)
      setVideoPublicId(it.publicId || '')
    } else {
      setSrc('')
      setVideoPublicId('')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Validation tối thiểu phía client — server vẫn validate lại.
    if (!src.trim()) {
      notify.error('Vui lòng nhập URL hoặc upload video.')
      return
    }
    if (provider !== 'youtube' && !poster.trim()) {
      notify.error('Vui lòng upload ảnh thumbnail (poster).')
      return
    }

    const body = {
      provider,
      src: src.trim(),
      title: title.trim() || null,
      durationLabel: durationLabel.trim() || null,
      poster: poster.trim() || undefined,
      posterPublicId: posterPublicId || null,
      videoPublicId: videoPublicId || null,
      published,
    }
    if (initial?.id) body.id = initial.id

    try {
      await upsertMut.mutateAsync(body)
      notify.success(initial ? 'Đã cập nhật video.' : 'Đã thêm video.')
      onClose()
    } catch (err) {
      notify.error(err?.message || 'Không lưu được video.')
    }
  }

  // Khi đổi provider → reset src + poster (tránh submit URL không khớp).
  const handleProviderChange = (next) => {
    setProvider(next)
    setSrc('')
    setPoster('')
    setPosterPublicId('')
    setVideoPublicId('')
  }

  const posterValue = poster
    ? [
        {
          id: posterPublicId || 'existing',
          name: 'Poster',
          url: poster,
          publicId: posterPublicId,
          mime: 'image/*',
          size: 0,
        },
      ]
    : []
  const fileValue =
    src && provider === 'upload'
      ? [
          {
            id: videoPublicId || 'existing',
            name: 'Video',
            url: src,
            publicId: videoPublicId,
            mime: 'video/*',
            size: 0,
          },
        ]
      : []

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{initial ? 'Sửa video giới thiệu' : 'Thêm video giới thiệu'}</DialogTitle>
          <DialogDescription>
            Video hiển thị ở HomePage. Có thể upload file mp4/webm hoặc paste link YouTube/Vimeo.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Provider */}
          <div className="space-y-1.5">
            <Label htmlFor="home-video-provider">Nguồn video</Label>
            <Select value={provider} onValueChange={handleProviderChange}>
              <SelectTrigger id="home-video-provider">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="youtube">
                  <span className="flex items-center gap-2">
                    <VideoIcon className="h-4 w-4 text-red-600" />
                    YouTube (paste URL)
                  </span>
                </SelectItem>
                <SelectItem value="vimeo">Vimeo (paste URL)</SelectItem>
                <SelectItem value="upload">
                  <span className="flex items-center gap-2">
                    <Upload className="h-4 w-4 text-slate-600" />
                    Upload file (mp4/webm)
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* URL hoặc Upload */}
          {provider === 'upload' ? (
            <>
              <FileUpload
                scope="content"
                scopeId={initial?.id || 'new'}
                kind="video"
                label="Video (mp4/webm)"
                hint="Tối đa 50MB. Upload lên Cloudinary."
                maxSizeMb={50}
                multiple={false}
                value={fileValue}
                onChange={handleVideoUpload}
              />
              <FileUpload
                scope="content"
                scopeId={initial?.id || 'new'}
                kind="image"
                label="Poster (thumbnail)"
                hint="Ảnh 16:9, tối đa 10MB. Hiển thị trước khi play."
                maxSizeMb={10}
                multiple={false}
                value={posterValue}
                onChange={handlePosterUpload}
              />
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="src" required>
                  URL {provider === 'youtube' ? 'YouTube' : 'Vimeo'}
                </Label>
                <Input
                  id="src"
                  value={src}
                  onChange={(e) => setSrc(e.target.value)}
                  placeholder={
                    provider === 'youtube'
                      ? 'https://www.youtube.com/watch?v=... hoặc https://youtu.be/...'
                      : 'https://vimeo.com/12345...'
                  }
                  required
                  maxLength={500}
                />
                <p className="text-[12px] text-slate-500">
                  {provider === 'youtube'
                    ? 'Server tự lấy thumbnail từ YouTube và chuyển sang embed URL.'
                    : 'Server chuyển sang Vimeo player URL. Cần upload poster riêng bên dưới.'}
                </p>
              </div>
              {provider === 'vimeo' && (
                <FileUpload
                  scope="content"
                  scopeId={initial?.id || 'new'}
                  kind="image"
                  label="Poster (thumbnail)"
                  hint="Vimeo không cung cấp free thumbnail — phải upload poster riêng."
                  maxSizeMb={10}
                  multiple={false}
                  value={posterValue}
                  onChange={handlePosterUpload}
                />
              )}
            </>
          )}

          {/* Title + duration */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="t">Tiêu đề</Label>
              <Input
                id="t"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Hành trình chữa lành cùng MIND"
                maxLength={255}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="d">Thời lượng (hiển thị)</Label>
              <Input
                id="d"
                value={durationLabel}
                onChange={(e) => setDurationLabel(e.target.value)}
                placeholder="VD: 3:24 phút"
                maxLength={100}
              />
            </div>
          </div>

          {/* Published toggle */}
          <div className="flex items-center justify-between gap-3">
            <Label htmlFor="home-video-published" className="text-sm font-normal">
              Hiển thị trên landing ngay sau khi lưu
            </Label>
            <Switch id="home-video-published" checked={published} onCheckedChange={setPublished} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={busy}>
              Huỷ
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {initial ? 'Lưu thay đổi' : 'Tạo video'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
