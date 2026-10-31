import { ImagePlus, Loader2 } from 'lucide-react'
import { useRef } from 'react'

import { ToolbarButton } from './ToolbarButton'

import { notify } from '@/components/ui/notify'
import { Input } from '@/components/ui/input'
import { useFileUpload } from '@/core/uploads/useFileUpload'

const MAX_IMAGE_MB = 10

/**
 * Upload an image (via BE → Cloudinary) and insert it at the cursor.
 * Images are never embedded as base64 so article HTML stays small.
 *
 * @param {{editor: object}} props
 */
export function ImageButton({ editor }) {
  const inputRef = useRef(null)
  const { upload, status } = useFileUpload()
  const uploading = status === 'uploading'

  const handleFile = async (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      notify.error('Chỉ chèn được tệp ảnh.')
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      notify.error(`Ảnh vượt quá ${MAX_IMAGE_MB}MB.`)
      return
    }
    try {
      const result = await upload(file, { scope: 'content', kind: 'image' })
      const src = result.secureUrl ?? result.url
      const alt = file.name.replace(/\.[^.]+$/, '')
      editor.chain().focus().setImage({ src, alt }).run()
    } catch (err) {
      notify.error(err?.message || 'Không tải được ảnh lên.')
    } finally {
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <>
      <ToolbarButton
        label={uploading ? 'Đang tải ảnh…' : 'Chèn ảnh'}
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? <Loader2 className="animate-spin" /> : <ImagePlus />}
      </ToolbarButton>
      <Input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
    </>
  )
}
