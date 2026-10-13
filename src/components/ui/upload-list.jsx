/**
 * @file UploadList — danh sách tài liệu CHỈ ĐỌC (không upload, không xoá).
 *
 * Dùng cho phía tham vấn viên xem tài liệu mà quản trị viên đã duyệt vào thư
 * viện mẫu / thư viện handout. Khác `FileUpload`: không có dropzone, không có
 * nút xoá — vì bản gốc thuộc admin, tham vấn viên không có quyền sửa.
 *
 * Muốn dùng lại thì clone (xem `core/storage/cloneUploads.js`).
 */

import { useMemo, useState } from 'react'
import {
  Download,
  FileSpreadsheet,
  FileText,
  File as FileIcon,
  FileVideo,
  Image as ImageIcon,
  Lock,
} from 'lucide-react'

import { downloadUpload } from '@/core/storage/downloadUpload'
import { formatFileSize, listUploads } from '@/core/storage/uploadMeta'

/** Định dạng được phép: ảnh, video, PDF, Word, Excel. */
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
 * @param {string} props.scope
 * @param {string} props.scopeId
 * @param {string} [props.label]
 * @param {string} [props.hint] - ghi chú nhỏ, ví dụ nguồn gốc
 * @param {boolean} [props.compact]
 */
export function UploadList({ scope, scopeId, label, hint, compact = false }) {
  const [error, setError] = useState('')
  const [version, setVersion] = useState(0)

  const items = useMemo(
    () => listUploads(scope, scopeId),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- version là tín hiệu thay đổi
    [scope, scopeId, version],
  )

  const handleDownload = async (item) => {
    const ok = await downloadUpload(item.id, item.name)
    if (!ok) setError('Không tìm thấy nội dung tệp trong bộ nhớ trình duyệt.')
  }

  if (items.length === 0) {
    return (
      <div>
        {label && <div className="text-xs font-semibold">{label}</div>}
        <p className="mt-1 rounded border border-dashed border-[var(--color-border)] px-3 py-3 text-center text-[11px] text-[var(--color-muted)]">
          Chưa có tài liệu nào trong nhóm này.
        </p>
      </div>
    )
  }

  return (
    <div>
      {label && (
        <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold">
          {label}
          <span className="inline-flex items-center gap-0.5 rounded bg-[var(--color-surface-2)] px-1.5 py-0.5 text-[10px] font-normal text-[var(--color-muted)]">
            <Lock className="h-2.5 w-2.5" /> chỉ đọc
          </span>
        </div>
      )}
      <ul className={compact ? 'space-y-1' : 'space-y-1.5'}>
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
            </li>
          )
        })}
      </ul>
      {hint && <p className="mt-1 text-[11px] text-[var(--color-muted)]">{hint}</p>}
      {error && <p className="mt-1 text-[11px] text-red-600">{error}</p>}
    </div>
  )
}
