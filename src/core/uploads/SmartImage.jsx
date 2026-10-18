/**
 * SmartImage — `<img>` wrapper có:
 * - Auto optimize URL qua Cloudinary (f_auto, q_auto, resize)
 * - LQIP (low-quality image placeholder) nếu có
 * - Fallback initials khi URL lỗi / 404
 *
 * Dùng thay `<img>` ở mọi chỗ render avatar/image/logo/content.
 * Component gốc `smart-image` đã có ở FE — nếu tồn tại thì refactor dần,
 * còn lại dùng tạm component này.
 */
import { useState } from 'react'

import { toCdnUrl } from './cloudinary'

import { cn } from '@/lib/utils'

/**
 * @param {object} props
 * @param {string|null} props.src - URL/publicId từ API
 * @param {string} [props.alt]
 * @param {string} [props.fallbackInitials] - hiển thị khi src lỗi (vd 'HA' cho Hà Anh)
 * @param {number} [props.w] - width cho Cloudinary transform
 * @param {number} [props.h] - height cho Cloudinary transform
 * @param {'fill'|'fit'|'limit'} [props.crop]
 * @param {string} [props.gravity]
 * @param {string} [props.className]
 * @param {string} [props.lqip] - low-quality placeholder (data URL)
 */
export function SmartImage({
  src,
  alt = '',
  fallbackInitials,
  w,
  h,
  crop,
  gravity,
  className,
  lqip,
  ...rest
}) {
  const [error, setError] = useState(false)
  const url = error ? null : toCdnUrl(src, { w, h, crop, gravity })

  if (!url && fallbackInitials) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-full bg-brand-100 text-brand-700 font-semibold',
          className,
        )}
        aria-label={alt}
      >
        {fallbackInitials}
      </div>
    )
  }

  if (!url) {
    return null
  }

  return (
    <img
      src={url}
      alt={alt}
      onError={() => setError(true)}
      className={className}
      style={lqip ? { backgroundImage: `url(${lqip})`, backgroundSize: 'cover' } : undefined}
      {...rest}
    />
  )
}
