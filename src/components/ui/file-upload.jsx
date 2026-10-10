/**
 * @file FileUpload — dropzone + danh sách tài liệu đính kèm.
 *
 * Dùng chung cho: tài liệu buổi học (session), thư viện mẫu, chứng chỉ hồ sơ.
 *
 * BACKEND: Upload qua BE `/uploads/image` hoặc `/uploads/file` (xem `core/uploads/uploadApi`).
 * BE sẽ stream lên Cloudinary, trả về `{ url, publicId, ... }`. Component chỉ
 * lưu metadata + URL trong React state (không dùng IndexedDB nữa).
 *
 * Mỗi item upload thành công sẽ được cache trong component state cho đến khi
 * component unmount. Khi parent cần URL để lưu vào DB, đọc từ `onChange(items)`.
 */

import {
  Download,
  FileSpreadsheet,
  FileText,
  File as FileIcon,
  FileVideo,
  Image as ImageIcon,
  Loader2,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useCallback, useRef, useState } from 'react'

import { useFileUpload } from '@/core/uploads/useFileUpload'
import { cn } from '@/lib/utils'

/** Định dạng được phép: ảnh, video, PDF, Word, Excel. */
export const UPLOAD_ACCEPT =
  'image/*,video/*,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx'

/** Chọn icon theo mime. */
function iconForMime(mime = '') {
  if (mime.startsWith('image/')) return ImageIcon
  if (mime.startsWith('video/')) return FileVideo
  if (mime.includes('pdf')) return FileText
  if (mime.includes('spreadsheet') || mime.includes('excel') || mime.match(/sheet/)) {
    return FileSpreadsheet
  }
  if (mime.includes('word') || mime.includes('document')) return FileText
  return FileIcon
}

/** Format dung lượng tệp (vd 1.4 MB). */
function formatFileSize(bytes) {
  if (!Number.isFinite(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/**
 * @param {object} props
 * @param {string} [props.scope] - nhóm upload (vd 'avatars' | 'handouts' | 'content')
 * @param {string} [props.scopeId] - id của entity chứa file (user-id, course-id, ...)
 * @param {number} [props.maxSizeMb=50]
 * @param {boolean} [props.multiple=true]
 * @param {string} [props.label='Tài liệu đính kèm']
 * @param {string} [props.hint]
 * @param {'image'|'file'} [props.kind='file'] - chọn endpoint upload
 * @param {Array<{id: string, name: string, url: string, publicId?: string, mime: string, size: number}>} [props.value]
 * @param {(items: Array) => void} [props.onChange]
 */
export function FileUpload({
  scope = 'misc',
  scopeId,
  maxSizeMb = 50,
  multiple = true,
  label = 'Tài liệu đính kèm',
  hint = 'Ảnh, video, PDF, Word hoặc Excel. Tối đa 50MB mỗi tệp.',
  kind = 'file',
  value = [],
  onChange,
  className,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const { upload, uploading, progress, error: uploadError, result: lastResult, reset } = useFileUpload()

  // items: danh sách file đã upload thành công (controlled từ parent qua value)
  const items = value

  const emitChange = useCallback(
    (next) => {
      if (typeof onChange === 'function') onChange(next)
    },
    [onChange],
  )

  /** Xử lý 1 danh sách file đã chọn. */
  const handleFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || [])
      if (files.length === 0) return
      setError('')

      const tooBig = files.find((f) => f.size > maxSizeMb * 1024 * 1024)
      if (tooBig) {
        setError(`"${tooBig.name}" vượt quá ${maxSizeMb}MB.`)
        return
      }

      // Upload tuần tự để tránh spam BE; có thể parallel nếu cần tốc độ.
      const nextItems = [...items]
      for (const file of files) {
        try {
          const result = await upload(file, { scope, publicId: scopeId, kind })
          nextItems.push({
            id: result.publicId,
            name: file.name,
            url: result.secureUrl ?? result.url,
            publicId: result.publicId,
            mime: file.type,
            size: file.size,
          })
          emitChange([...nextItems])
        } catch (err) {
          setError(err?.message || 'Không tải lên được tệp.')
          break
        }
      }
      // Reset input để chọn lại cùng tệp vẫn trigger onChange
      if (inputRef.current) inputRef.current.value = ''
    },
    [emitChange, items, kind, maxSizeMb, scope, scopeId, upload],
  )

  const handleDelete = useCallback(
    (item) => {
      // Note: BE delete không bắt buộc — chỉ remove khỏi danh sách hiện tại.
      // Nếu muốn xoá thật trên Cloudinary, gọi deleteUpload(item.publicId) ở đây.
      const next = items.filter((it) => it.id !== item.id)
      emitChange(next)
    },
    [emitChange, items],
  )

  const handleDownload = useCallback((item) => {
    // Mở URL trong tab mới (Cloudinary serve trực tiếp).
    window.open(item.url, '_blank', 'noopener,noreferrer')
  }, [])

  return (
    <div className={cn('space-y-2', className)}>
      <div className="text-xs font-semibold">{label}</div>

      {/* Dropzone — click để chọn, hoặc kéo thả file vào đây */}
      <div
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            inputRef.current?.click()
          }
        }}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        role="button"
        tabIndex={0}
        aria-label={label}
        className={cn(
          'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-4 py-6 text-center transition',
          dragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-[var(--color-border)] hover:border-brand-300 hover:bg-brand-50/40',
          uploading && 'pointer-events-none opacity-60',
        )}
      >
        {uploading ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
            <span className="text-xs font-semibold">Đang tải lên… {progress}%</span>
          </>
        ) : (
          <>
            <Upload className="h-5 w-5 text-brand-500" />
            <span className="text-xs font-semibold">
              Bấm để chọn tệp hoặc kéo thả vào đây
            </span>
            <span className="text-[11px] text-[var(--color-muted)]">{hint}</span>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={UPLOAD_ACCEPT}
        multiple={multiple}
        onChange={(e) => handleFiles(e.target.files)}
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
      />

      {(error || uploadError) && (
        <p className="flex items-start gap-1 rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">
          <X className="mt-0.5 h-3 w-3 shrink-0" />
          {error || uploadError?.message}
        </p>
      )}

      {items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((item) => {
            const Icon = iconForMime(item.mime)
            return (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5"
              >
                <Icon className="h-4 w-4 shrink-0 text-brand-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-medium">{item.name}</span>
                  <span className="block text-[11px] text-[var(--color-muted)]">
                    {formatFileSize(item.size)}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => handleDownload(item)}
                  aria-label={`Tải xuống ${item.name}`}
                  className="rounded p-1 text-[var(--color-muted)] hover:bg-brand-50 hover:text-brand-700"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label={`Xoá ${item.name}`}
                  className="rounded p-1 text-[var(--color-muted)] hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
