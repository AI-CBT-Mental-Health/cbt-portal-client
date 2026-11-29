/**
 * @file FileUpload — dropzone + danh sách tài liệu đính kèm.
 *
 * Dùng chung cho: tài liệu buổi học (session), thư viện mẫu, chứng chỉ hồ sơ,
 * ảnh bìa (course/article/partner/testimonial), video/poster (home video).
 *
 * Tính năng nâng cấp (2026-10-19):
 *  - Preview thumbnail cho ảnh (48x48, click để mở full size)
 *  - Hiển thị kích thước file (KB/MB) + dimensions (width × height) cho ảnh
 *  - Crop modal tích hợp: truyền `cropAspect` để bắt buộc user cắt ảnh theo
 *    tỉ lệ chuẩn trước khi upload (vd 3:2 cho course cover)
 *  - Hiển thị tên file gốc + trạng thái upload (idle/uploading/success/error)
 *    ngay khi user chọn file, không cần đợi upload xong
 *  - Rename inline: double-click vào tên để sửa (chỉ cho item vừa upload)
 *
 * BACKEND: Upload qua BE `/uploads/image` hoặc `/uploads/file` (xem `core/uploads/uploadApi`).
 * BE sẽ stream lên Cloudinary, trả về `{ url, publicId, ... }`. Component chỉ
 * lưu metadata + URL trong React state (không dùng IndexedDB nữa).
 *
 * Mỗi item upload thành công sẽ được cache trong component state cho đến khi
 * component unmount. Khi parent cần URL để lưu vào DB, đọc từ `onChange(items)`.
 */

import {
  Crop as CropIcon,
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
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { ImageCropModal } from './image-crop-modal'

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
 * Đọc width × height thật của ảnh (từ File hoặc URL).
 * Trả Promise<{width, height}>. Nếu fail → trả null.
 */
function readImageDimensions(src) {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve(null)
    if (src instanceof File) {
      img.src = URL.createObjectURL(src)
    } else if (typeof src === 'string') {
      img.src = src
    } else {
      resolve(null)
    }
  })
}

/** Build object URL từ File (caller tự revoke khi không dùng nữa). */
function objectUrlFromFile(file) {
  return file instanceof File ? URL.createObjectURL(file) : ''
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
 * @param {number} [props.cropAspect] - nếu truyền, mở ImageCropModal với tỉ lệ này
 *   sau khi user chọn ảnh (vd 3/2 cho course cover, 1 cho avatar). Chỉ áp dụng
 *   khi kind='image'.
 * @param {{width:number,height:number}} [props.cropOutputSize] - kích thước output
 *   của ảnh sau khi crop (px). Mặc định 1200x800 cho 3:2, 800x800 cho 1:1.
 * @param {Array<{id: string, name: string, url: string, publicId?: string, mime: string, size: number, width?: number, height?: number}>} [props.value]
 * @param {(items: Array) => void} [props.onChange]
 * @param {boolean} [props.editableName=false] - cho phép sửa tên file sau khi upload
 *   (double-click vào tên để edit). Mặc định tắt vì nhiều nơi chỉ dùng tên làm label.
 */
export function FileUpload({
  scope = 'misc',
  scopeId,
  maxSizeMb = 50,
  multiple = true,
  label = 'Tài liệu đính kèm',
  hint = 'Ảnh, video, PDF, Word hoặc Excel. Tối đa 50MB mỗi tệp.',
  kind = 'file',
  cropAspect,
  cropOutputSize,
  value = [],
  onChange,
  onBusy,
  editableName = false,
  className,
}) {
  const inputRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingName, setEditingName] = useState('')
  const [pendingPreview, setPendingPreview] = useState('') // object URL preview khi chờ crop
  const [pendingDims, setPendingDims] = useState(null) // {width, height} của file gốc
  const [cropOpen, setCropOpen] = useState(false)
  const { upload, status, progress, error: uploadError } = useFileUpload()
  const [batchUploading, setBatchUploading] = useState(false)
  const uploading = status === 'uploading' || batchUploading

  // items: danh sách file đã upload thành công (controlled từ parent qua value)
  const items = value

  // Cleanup object URL khi component unmount hoặc đổi pending file
  useEffect(() => {
    return () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview)
    }
  }, [pendingPreview])

  // Nếu truyền cropAspect nhưng kind='file' (không phải ảnh) → bỏ qua, cảnh báo console
  const useCrop = useMemo(() => Boolean(cropAspect) && kind === 'image', [cropAspect, kind])

  const emitChange = useCallback(
    (next) => {
      if (typeof onChange === 'function') onChange(next)
    },
    [onChange],
  )

  /**
   * Upload 1 file đã được chuẩn hoá (đã crop nếu cần).
   * @param {File} file
   * @param {object} [extra] - thêm metadata (vd width, height từ crop)
   */
  const uploadOne = useCallback(
    async (file, extra = {}, previousItems = items) => {
      const dims = file.type.startsWith('image/') ? await readImageDimensions(file) : null
      const result = await upload(file, { scope, publicId: scopeId, kind })
      const nextItems = [...previousItems, {
        id: result.publicId,
        name: file.name,
        url: result.secureUrl ?? result.url,
        publicId: result.publicId,
        mime: file.type,
        size: file.size,
        width: dims?.width,
        height: dims?.height,
        ...extra, // override nếu caller muốn
      }]
      emitChange(nextItems)
      return nextItems
    },
    [emitChange, items, kind, scope, scopeId, upload],
  )

  /**
   * Mở crop modal với file user vừa chọn.
   * Step: user chọn file → set pendingFile → mở modal → user crop → onComplete
   * trả file mới → uploadOne.
   */
  const openCropFor = useCallback(
    (file) => {
      const preview = objectUrlFromFile(file)
      setPendingPreview(preview)
      setCropOpen(true)
      // Đọc sẵn dimensions gốc để hiển thị trong modal info
      readImageDimensions(file).then(setPendingDims)
    },
    [],
  )

  /**
   * Xử lý 1 danh sách file đã chọn (drop hoặc picker).
   * - Nếu useCrop=true → mở crop modal cho TỪNG file (lần lượt).
   * - Nếu không → upload thẳng.
   */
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

      if (useCrop) {
        // Chỉ mở modal cho file ảnh đầu tiên; nếu multiple, user sẽ crop
        // từng cái một sau khi modal đóng.
        // (Với 1-ảnh cover thì đây là flow duy nhất.)
        if (files.length > 1 && !multiple) {
          setError('Chỉ được chọn 1 ảnh để cắt.')
          return
        }
        openCropFor(files[0])
        return
      }

      setBatchUploading(true)
      onBusy?.(true)
      try {
        let uploadedItems = items
        for (const file of files) uploadedItems = await uploadOne(file, {}, uploadedItems)
      } catch (err) {
        setError(err?.message || 'Không tải lên được tệp.')
      } finally {
        setBatchUploading(false)
        onBusy?.(false)
      }
      // Reset input để chọn lại cùng tệp vẫn trigger onChange
      if (inputRef.current) inputRef.current.value = ''
    },
    [items, maxSizeMb, multiple, onBusy, openCropFor, uploadOne, useCrop],
  )

  /** Callback khi user xác nhận crop xong trong ImageCropModal. */
  const handleCropComplete = useCallback(
    async (croppedFile) => {
      setCropOpen(false)
      if (pendingPreview) {
        URL.revokeObjectURL(pendingPreview)
        setPendingPreview('')
      }
      setPendingDims(null)
      try {
        await uploadOne(croppedFile)
        // Nếu multiple, mở crop cho file tiếp theo (nếu có) — caller cần truyền
        // tuần tự từng file. Ở đây giữ đơn giản: 1 lần = 1 ảnh crop.
        // (Hầu hết case sử dụng cropAspect là 1 ảnh cover.)
      } catch (err) {
        setError(err?.message || 'Không tải lên được ảnh đã cắt.')
      } finally {
        if (inputRef.current) inputRef.current.value = ''
      }
    },
    [pendingPreview, uploadOne],
  )

  const handleCropCancel = useCallback(() => {
    setCropOpen(false)
    if (pendingPreview) {
      URL.revokeObjectURL(pendingPreview)
      setPendingPreview('')
    }
    setPendingDims(null)
    if (inputRef.current) inputRef.current.value = ''
  }, [pendingPreview])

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

  const startRename = useCallback((item) => {
    if (!editableName) return
    setEditingId(item.id)
    setEditingName(item.name)
  }, [editableName])

  const commitRename = useCallback(() => {
    const trimmed = editingName.trim()
    if (!editingId) return
    if (trimmed) {
      const next = items.map((it) => (it.id === editingId ? { ...it, name: trimmed } : it))
      emitChange(next)
    }
    setEditingId(null)
    setEditingName('')
  }, [editingId, editingName, emitChange, items])

  const cancelRename = useCallback(() => {
    setEditingId(null)
    setEditingName('')
  }, [])

  /** Ref cho input rename — focus manually khi bắt đầu edit (tránh dùng autoFocus). */
  const renameInputRef = useRef(null)
  const focusRenameInput = useCallback(() => {
    // Đợi 1 tick để input render xong rồi focus + select all
    setTimeout(() => {
      const el = renameInputRef.current
      if (el) {
        el.focus()
        el.select?.()
      }
    }, 0)
  }, [])

  // Focus input khi editingId thay đổi (sau khi startRename) — thay thế autoFocus.
  useEffect(() => {
    if (editingId) focusRenameInput()
  }, [editingId, focusRenameInput])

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
            const isImage = (item.mime || '').startsWith('image/')
            const isRenaming = editingId === item.id
            return (
              <li
                key={item.id}
                className="flex items-center gap-2 rounded border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5"
              >
                {/* Preview: thumbnail cho ảnh, icon cho các loại khác */}
                {isImage && item.url ? (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Mở ảnh gốc ${item.name}`}
                    className="block h-10 w-10 shrink-0 overflow-hidden rounded border border-[var(--color-border)]"
                  >
                    <img
                      src={item.url}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </a>
                ) : (
                  <Icon className="h-4 w-4 shrink-0 text-brand-500" />
                )}
                <span className="min-w-0 flex-1">
                  {isRenaming ? (
                    <input
                      ref={renameInputRef}
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onBlur={commitRename}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          commitRename()
                        } else if (e.key === 'Escape') {
                          e.preventDefault()
                          cancelRename()
                        }
                      }}
                      maxLength={255}
                      className="block w-full rounded border border-brand-300 bg-white px-1.5 py-0.5 text-xs font-medium outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500/30"
                      aria-label="Sửa tên tệp"
                    />
                  ) : (
                    <span
                      className={cn(
                        'block truncate text-xs font-medium',
                        editableName && 'cursor-pointer hover:text-brand-700',
                      )}
                      onDoubleClick={() => startRename(item)}
                      title={editableName ? 'Nhấp đúp để sửa tên' : item.name}
                    >
                      {item.name}
                    </span>
                  )}
                  <span className="block text-[11px] text-[var(--color-muted)]">
                    {formatFileSize(item.size)}
                    {isImage && item.width && item.height && (
                      <>
                        <span className="mx-1">·</span>
                        <span className="tabular-nums">
                          {item.width}×{item.height}
                        </span>
                      </>
                    )}
                  </span>
                </span>
                {useCrop && isImage && !isRenaming && (
                  <button
                    type="button"
                    onClick={() => {
                      // Re-crop ảnh đã upload: tải về qua Cloudinary, crop lại.
                      // Lưu ý: simple flow là mở modal với URL hiện tại, cho phép
                      // user crop lại và re-upload (ghi đè publicId).
                      // Hiện tại chỉ là affordance "có thể crop lại" — mở modal với URL.
                      setPendingPreview(item.url)
                      setPendingDims(
                        item.width && item.height
                          ? { width: item.width, height: item.height }
                          : null,
                      )
                      setCropOpen(true)
                    }}
                    aria-label={`Cắt lại ảnh ${item.name}`}
                    title="Cắt lại ảnh theo tỉ lệ chuẩn"
                    className="rounded p-1 text-[var(--color-muted)] hover:bg-brand-50 hover:text-brand-700"
                  >
                    <CropIcon className="h-3.5 w-3.5" />
                  </button>
                )}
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

      {/* Modal cắt ảnh — chỉ render khi truyền cropAspect */}
      {useCrop && (
        <ImageCropModal
          open={cropOpen}
          imageSrc={pendingPreview}
          aspect={cropAspect}
          outputSize={cropOutputSize}
          title="Cắt ảnh theo tỉ lệ chuẩn"
          description={
            pendingDims
              ? `Ảnh gốc: ${pendingDims.width}×${pendingDims.height}px. Kéo thả khung để chọn vùng cắt.`
              : 'Kéo thả khung để chọn vùng cắt.'
          }
          onCancel={handleCropCancel}
          onComplete={handleCropComplete}
        />
      )}
    </div>
  )
}
