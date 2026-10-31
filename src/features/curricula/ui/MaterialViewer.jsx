/**
 * @file MaterialViewer — xem trước một tài liệu buổi học ngay trong trình duyệt.
 *
 * Ảnh/video dùng thẻ native; PDF/Word/Excel/PowerPoint dùng `@file-viewer/react`
 * (preset Office tự đăng ký qua `fileViewerRenderers()` trong `vite.config.js`),
 * render hoàn toàn phía client — không gửi file sang dịch vụ convert bên ngoài.
 *
 * FileViewer kéo theo PDF.js / worker nên được lazy-load: chỉ tải khi người
 * dùng thật sự mở một tài liệu văn phòng.
 */
import { Download, FileQuestion, Loader2 } from 'lucide-react'
import { lazy, Suspense } from 'react'

import { materialExtension, materialKind } from '../domain/sessionStudy'

const FileViewer = lazy(() => import('@file-viewer/react').then((m) => ({ default: m.FileViewer })))

const VIEWER_OPTIONS = { theme: 'light', toolbar: { position: 'top' } }

function ViewerFallback() {
  return (
    <div
      role="status"
      className="flex h-full items-center justify-center gap-2 text-sm text-slate-600"
    >
      <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      Đang mở tài liệu…
    </div>
  )
}

/**
 * @param {{ material: { url: string, name: string, mime?: string|null, size?: number|null } }} props
 */
export function MaterialViewer({ material }) {
  const kind = materialKind(material)

  if (kind === 'image') {
    return (
      <img
        src={material.url}
        alt={material.name}
        className="mx-auto max-h-[70vh] w-auto rounded-lg object-contain"
      />
    )
  }

  if (kind === 'video') {
    return (
      // eslint-disable-next-line jsx-a11y/media-has-caption -- therapist-uploaded video; no caption upload flow exists yet.
      <video
        src={material.url}
        controls
        preload="metadata"
        className="mx-auto max-h-[70vh] w-full rounded-lg bg-black"
        aria-label={material.name}
      >
        Trình duyệt không hỗ trợ phát video này.
      </video>
    )
  }

  if (kind === 'document') {
    const ext = materialExtension(material)
    return (
      <div className="h-[70vh] overflow-hidden rounded-lg border border-slate-900/[0.08]">
        <Suspense fallback={<ViewerFallback />}>
          <FileViewer
            url={material.url}
            // Tên + đuôi giúp viewer chọn đúng renderer khi URL Cloudinary không có extension.
            name={
              material.name.toLowerCase().endsWith(`.${ext}`)
                ? material.name
                : `${material.name}.${ext}`
            }
            type={ext}
            size={material.size ?? undefined}
            options={VIEWER_OPTIONS}
            className="h-full"
            aria-label={`Xem trước ${material.name}`}
          />
        </Suspense>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-lg bg-slate-50 px-6 py-12 text-center">
      <FileQuestion className="h-8 w-8 text-slate-400" aria-hidden="true" />
      <p className="text-sm text-slate-600">Định dạng này chưa xem trước được.</p>
      <a href={material.url} target="_blank" rel="noopener noreferrer" className="cbt-action">
        <Download className="h-4 w-4" aria-hidden="true" /> Tải xuống
      </a>
    </div>
  )
}
