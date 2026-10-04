/**
 * @file FileUpload — dropzone + danh sách tài liệu đính kèm.
 *
 * Dùng chung cho: tài liệu buổi học (session), thư viện mẫu, chứng chỉ hồ sơ.
 * File nhị phân nằm ở IndexedDB (`uploadDb`), metadata ở localStorage
 * (`uploadMeta`) — xem 2 file đó để hiểu vì sao tách vậy.
 *
 * Giới hạn đã biết: dung lượng theo origin của trình duyệt. Video dài sẽ
 * nhanh đầy, nên component có `maxSizeMb` mặc định 50MB và báo lỗi rõ ràng
 * thay vì để IndexedDB ném QuotaExceededError.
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
import { useCallback, useMemo, useRef, useState } from 'react'

import { deleteFile, getObjectUrl, makeUploadId, putFile } from '@/core/storage/uploadDb'
import {
  addUploadMeta,
  formatFileSize,
  listUploads,
  removeUploadMeta,
} from '@/core/storage/uploadMeta'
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

/**
 * @param {object} props
 * @param {string} [props.scope] - nhóm gắn file, vd 'session' | 'profile'
 * @param {string} [props.scopeId] - id của session/curriculum chứa file
 * @param {number} [props.maxSizeMb]
 * @param {boolean} [props.multiple]
 * @param {string} [props.label]
 * @param {string} [props.hint] - mô tả phụ
 */
export function FileUpload({
  scope,
  scopeId,
  maxSizeMb = 50,
  multiple = true,
  label = 'Tài liệu đính kèm',
  hint = 'Ảnh, video, PDF, Word hoặc Excel. Tối đa 50MB mỗi tệp.',
  className,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)
  const [version, setVersion] = useState(0)
  const inputRef = useRef(null)

  /**
   * Danh sách tài liệu đọc thẳng từ metadata mỗi lần render thay vì setState
   * trong effect — tránh cascading render, và vẫn đúng khi scope đổi.
   * `version` chỉ dùng để ép tính lại sau khi có thao tác ghi/­xoá.
   */
  const items = useMemo(
    () => listUploads(scope, scopeId),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version là tín hiệu thay đổi
    [scope, scopeId, version],
  )

  /** Bắt React tính lại `items` sau khi metadata thay đổi. */
  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  /** Xử lý 1 danh sách file đã chọn. */
  const handleFiles = useCallback(
    async (fileList) => {
      const files = Array.from(fileList || [])
      if (files.length === 0) return
      setError('')
      setBusy(true)
      const tooBig = files.find((f) => f.size > maxSizeMb * 1024 * 1024)
      if (tooBig) {
        setBusy(false)
        setError(`"${tooBig.name}" vượt quá ${maxSizeMb}MB.`)
        return
      }
      try {
        for (const file of files) {
          const id = makeUploadId(file)
          const info = await putFile(id, file)
          addUploadMeta({
            ...info,
            scope,
            scopeId,
            createdAt: new Date().toISOString(),
          })
        }
        refresh()
      } catch (err) {
        setError(err?.message || 'Không tải lên được tệp.')
      } finally {
        setBusy(false)
        // Reset input để chọn lại cùng một tệp vẫn kích hoạt onChange.
        if (inputRef.current) inputRef.current.value = ''
      }
    },
    [maxSizeMb, refresh, scope, scopeId],
  )

  /** Tải file về máy người dùng. */
  const handleDownload = async (item) => {
    const url = await getObjectUrl(item.id)
    if (!url) {
      setError('Không tìm thấy nội dung tệp trong bộ nhớ trình duyệt.')
      return
    }
    const a = document.createElement('a')
    a.href = url
    a.download = item.name
    a.click()
    // Thu hồi URL sau khi trình duyệt đã bắt đầu tải.
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const handleDelete = async (item) => {
    await deleteFile(item.id)
    removeUploadMeta(item.id)
    refresh()
  }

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
          busy && 'pointer-events-none opacity-60',
        )}
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
        ) : (
          <Upload className="h-5 w-5 text-brand-500" />
        )}
        <span className="text-xs font-semibold">
          {busy ? 'Đang tải lên…' : 'Bấm để chọn tệp hoặc kéo thả vào đây'}
        </span>
        <span className="text-[11px] text-[var(--color-muted)]">{hint}</span>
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

      {error && (
        <p className="flex items-start gap-1 rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">
          <X className="mt-0.5 h-3 w-3 shrink-0" />
          {error}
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
