/**
 * ImageCropModal — modal cắt ảnh theo tỉ lệ cố định.
 *
 * Dùng cho: cover image (course, article, partner, testimonial, ...).
 * Dùng `react-easy-crop` làm core crop UI, output cuối cùng là 1 File (Blob) đã
 * crop theo kích thước pixel mong muốn — caller sẽ upload File này thay vì file gốc.
 *
 * Props:
 *  - open: boolean — mở/đóng modal
 *  - imageSrc: string | null — URL ảnh gốc (data URL hoặc object URL từ File)
 *  - aspect: number — tỉ lệ crop, vd 3/2 cho course cover, 1 cho avatar
 *  - outputSize: { width, height } — kích thước output mong muốn (px)
 *  - title, description — text tiếng Việt hiển thị
 *  - onCancel: () => void
 *  - onComplete: (file: File) => void — callback trả về file đã crop
 */
import { Loader2 } from 'lucide-react'
import { useCallback, useState } from 'react'
import Cropper from 'react-easy-crop'

import { Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui'

/**
 * Load ảnh từ URL thành HTMLImageElement.
 * Cần crossOrigin='anonymous' để canvas không bị "tainted" khi export blob.
 */
function createImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (e) => reject(e))
    image.setAttribute('crossOrigin', 'anonymous')
    image.src = url
  })
}

/**
 * Crop ảnh thành blob dạng JPEG (chất lượng 0.92).
 * @param {string} imageSrc
 * @param {{x:number,y:number,width:number,height:number}} pixelCrop
 * @param {{width:number,height:number}} outputSize — kích thước cuối cùng
 * @returns {Promise<Blob>}
 */
async function getCroppedBlob(imageSrc, pixelCrop, outputSize) {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D không khả dụng')

  // Resize output xuống đúng kích thước mong muốn (vd 1200x800 cho course cover)
  canvas.width = outputSize.width
  canvas.height = outputSize.height

  // Fill background trắng (JPEG không hỗ trợ transparency, tránh nền đen)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  // Vẽ phần ảnh đã crop (pixelCrop tính theo ảnh gốc)
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    outputSize.width,
    outputSize.height,
  )

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Không tạo được blob từ canvas'))),
      'image/jpeg',
      0.92,
    )
  })
}

/**
 * Default output size theo tỉ lệ aspect — dùng khi caller không truyền outputSize.
 * Dựa trên Cloudinary best practice: ảnh cover ~1200px wide là đủ cho hầu hết
 * landing page, không quá nặng.
 */
function defaultOutputSize(aspect) {
  if (!aspect || aspect <= 0) return { width: 1200, height: 800 }
  if (Math.abs(aspect - 1) < 0.01) return { width: 800, height: 800 } // vuông
  if (Math.abs(aspect - 3 / 2) < 0.01) return { width: 1200, height: 800 } // 3:2
  if (Math.abs(aspect - 16 / 9) < 0.01) return { width: 1280, height: 720 } // 16:9
  if (Math.abs(aspect - 4 / 3) < 0.01) return { width: 1200, height: 900 } // 4:3
  // Fallback: giữ 1200 width, tính height theo aspect
  return { width: 1200, height: Math.round(1200 / aspect) }
}

export function ImageCropModal({
  open,
  imageSrc,
  aspect = 3 / 2,
  outputSize,
  title = 'Cắt ảnh',
  description,
  onCancel,
  onComplete,
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // Khi imageSrc đổi, reset crop state bằng cách remount component (key).
  // Tránh dùng useEffect + setState (lint react-hooks/set-state-in-effect).
  // Caller có thể truyền `key={imageSrc}` ở ngoài nếu cần; ở đây dùng internal key.

  const onCropComplete = useCallback((_area, pixels) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const handleConfirm = async () => {
    if (!imageSrc || !croppedAreaPixels) {
      setError('Chưa chọn vùng cắt. Hãy điều chỉnh khung trong ảnh.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const finalSize = outputSize || defaultOutputSize(aspect)
      const blob = await getCroppedBlob(imageSrc, croppedAreaPixels, finalSize)
      // Wrap blob thành File để giữ mime + dễ truyền vào FormData
      const ext = 'jpg'
      const filename = `cropped-${Date.now()}.${ext}`
      const file = new File([blob], filename, { type: 'image/jpeg' })
      onComplete(file)
    } catch (e) {
      setError(e?.message || 'Cắt ảnh thất bại. Vui lòng thử lại.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !busy && onCancel()}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* key={imageSrc ?? 'empty'} reset mọi state (crop/zoom/rotation) khi
            user chọn ảnh mới. Tránh dùng useEffect + setState. */}
        <div className="space-y-3" key={imageSrc ?? 'empty'}>
          {/* Cropper phải nằm trong container có position: relative + width/height cố định */}
          <div
            className="relative w-full overflow-hidden rounded-md border border-[var(--color-border)] bg-black/90"
            style={{ height: 420 }}
          >
            {imageSrc ? (
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={aspect}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={setRotation}
                onCropComplete={onCropComplete}
                objectFit="contain"
                showGrid={true}
                restrictPosition={true}
                style={{
                  containerStyle: { background: 'rgba(0,0,0,0.9)' },
                }}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-300">
                Đang tải ảnh…
              </div>
            )}
          </div>

          {/* Slider zoom + rotation */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Phóng to: <span className="tabular-nums">{zoom.toFixed(2)}x</span>
              </label>
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-brand-600"
                aria-label="Phóng to"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-slate-700">
                Xoay: <span className="tabular-nums">{rotation}°</span>
              </label>
              <input
                type="range"
                min={-180}
                max={180}
                step={1}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value))}
                className="w-full accent-brand-600"
                aria-label="Xoay ảnh"
              />
            </div>
          </div>

          {error && (
            <p className="rounded bg-red-50 px-2 py-1.5 text-xs text-red-700">{error}</p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
            Huỷ
          </Button>
          <Button type="button" onClick={handleConfirm} disabled={busy || !imageSrc}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Cắt & sử dụng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
